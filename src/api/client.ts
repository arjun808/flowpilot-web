import axios, {
  AxiosError,
  AxiosHeaders,
  type InternalAxiosRequestConfig,
} from 'axios'
import type { ApiSuccessResponse } from './types.ts'

const rawApiBaseUrl = import.meta.env.VITE_API_BASE_URL?.trim()
export const API_BASE_URL = rawApiBaseUrl
  ? rawApiBaseUrl.replace(/\/+$/, '')
  : '/api/v1'

const API_BASE_PATHNAME = (() => {
  try {
    if (
      API_BASE_URL.startsWith('http://') ||
      API_BASE_URL.startsWith('https://')
    ) {
      return new URL(API_BASE_URL).pathname.replace(/\/+$/, '')
    }
  } catch {
    // Fall back to relative path
  }
  return API_BASE_URL
})()

interface RetryableRequestConfig extends InternalAxiosRequestConfig {
  _retry?: boolean
  _sessionEpoch?: number
}

/**
 * Auth endpoints that must never trigger a token refresh on 401.
 */
const NO_REFRESH_PATHS = new Set([
  '/auth/login',
  '/auth/register',
  '/auth/forgot-password',
  '/auth/reset-password',
  '/auth/refresh',
  '/auth/logout',
])

// In-memory only access token store. Never persisted to localStorage or sessionStorage.
let accessToken: string | null = null
let sessionEpoch = 0
let refreshPromise: Promise<string | null> | null = null
let onSessionExpired: (() => void) | null = null

const tokenListeners = new Set<(hasToken: boolean) => void>()

function notifyTokenListeners(): void {
  const hasToken = accessToken !== null
  for (const listener of tokenListeners) {
    listener(hasToken)
  }
}

export function subscribeTokenPresence(
  listener: (hasToken: boolean) => void,
): () => void {
  tokenListeners.add(listener)
  return () => {
    tokenListeners.delete(listener)
  }
}

export function getAccessToken(): string | null {
  return accessToken
}

export function hasAccessToken(): boolean {
  return accessToken !== null
}

export function getSessionEpoch(): number {
  return sessionEpoch
}

export function setAccessToken(
  token: string | null,
  expectedEpoch?: number,
): boolean {
  if (expectedEpoch !== undefined && expectedEpoch !== sessionEpoch) {
    return false
  }
  const previous = accessToken
  accessToken = token
  if ((previous !== null) !== (token !== null)) {
    notifyTokenListeners()
  }
  return true
}

/**
 * Clears the in-memory token and advances the session epoch so any in-flight
 * refresh or protected request from the previous session cannot restore it.
 */
export function clearSessionToken(): void {
  sessionEpoch += 1
  refreshPromise = null
  const hadToken = accessToken !== null
  accessToken = null
  if (hadToken) {
    notifyTokenListeners()
  }
}

export function setOnSessionExpired(handler: (() => void) | null): void {
  onSessionExpired = handler
}

function normalizeRequestPath(url: string | undefined): string {
  if (!url) return ''
  const withoutQuery = url.split('?')[0]?.split('#')[0] ?? ''
  if (!withoutQuery) return ''
  // Handle full URLs if passed
  try {
    if (
      withoutQuery.startsWith('http://') ||
      withoutQuery.startsWith('https://')
    ) {
      const pathname = new URL(withoutQuery).pathname
      return API_BASE_PATHNAME && pathname.startsWith(API_BASE_PATHNAME)
        ? pathname.slice(API_BASE_PATHNAME.length)
        : pathname
    }
  } catch {
    // Fall through to relative path handling
  }
  return withoutQuery.startsWith('/') ? withoutQuery : `/${withoutQuery}`
}

function shouldSkipRefresh(url: string | undefined): boolean {
  const path = normalizeRequestPath(url)
  return NO_REFRESH_PATHS.has(path)
}

function attachBearerHeader(
  config: InternalAxiosRequestConfig,
  token: string,
): void {
  if (!config.headers) {
    config.headers = new AxiosHeaders()
  }
  config.headers.set('Authorization', `Bearer ${token}`)
}

/**
 * Dedicated Axios instance without auth/refresh interceptors.
 * Used for POST /auth/refresh (and POST /auth/logout) to prevent recursion.
 */
export const refreshClient = axios.create({
  baseURL: API_BASE_URL,
  withCredentials: true,
  timeout: 15000,
  headers: {
    'Content-Type': 'application/json',
  },
})

/**
 * Main Axios instance for application API requests.
 */
export const apiClient = axios.create({
  baseURL: API_BASE_URL,
  withCredentials: true,
  timeout: 15000,
  headers: {
    'Content-Type': 'application/json',
  },
})

/**
 * Performs a single-flight access token refresh using the HttpOnly refresh cookie.
 * Concurrent callers share the same in-flight promise to avoid rotating the token
 * multiple times. Results are discarded if logout or session reset occurred mid-flight.
 */
export function refreshAccessToken(): Promise<string | null> {
  if (refreshPromise) {
    return refreshPromise
  }

  const requestEpoch = sessionEpoch

  const pending = refreshClient
    .post<ApiSuccessResponse<{ accessToken: string }>>('/auth/refresh')
    .then((response) => {
      const newToken = response.data?.data?.accessToken
      if (typeof newToken !== 'string' || !newToken.trim()) {
        if (requestEpoch === sessionEpoch) {
          clearSessionToken()
        }
        return null
      }

      // Discard token if a logout / session reset occurred while refreshing.
      if (!setAccessToken(newToken, requestEpoch)) {
        return null
      }
      return newToken
    })
    .catch(() => {
      if (requestEpoch === sessionEpoch) {
        if (accessToken) onSessionExpired?.()
        else clearSessionToken()
      }
      return null
    })
    .finally(() => {
      if (refreshPromise === pending) {
        refreshPromise = null
      }
    })

  refreshPromise = pending
  return pending
}

apiClient.interceptors.request.use((config: RetryableRequestConfig) => {
  config._sessionEpoch = sessionEpoch

  if (!shouldSkipRefresh(config.url) && accessToken) {
    attachBearerHeader(config, accessToken)
  }

  return config
})

apiClient.interceptors.response.use(
  (response) => response,
  async (error: AxiosError) => {
    const originalRequest = error.config as RetryableRequestConfig | undefined

    if (!originalRequest) {
      return Promise.reject(error)
    }

    const status = error.response?.status

    if (
      status === 401 &&
      originalRequest._retry &&
      originalRequest._sessionEpoch === sessionEpoch
    )
      onSessionExpired?.()
    // Never retry or trigger token refresh on rate-limit (429), non-401 (including 403),
    // already-retried requests, or excluded auth endpoints.
    if (
      status === 429 ||
      status !== 401 ||
      originalRequest._retry ||
      shouldSkipRefresh(originalRequest.url)
    ) {
      return Promise.reject(error)
    }

    // If the user already logged out before this 401 returned, do not refresh.
    if (
      originalRequest._sessionEpoch !== undefined &&
      originalRequest._sessionEpoch !== sessionEpoch
    ) {
      return Promise.reject(error)
    }

    // Only attempt refresh if the request belonged to an active authenticated session.
    if (!accessToken && !originalRequest.headers?.get?.('Authorization')) {
      return Promise.reject(error)
    }

    originalRequest._retry = true
    const retryEpoch = sessionEpoch

    // A concurrent request may already have rotated the token.
    const refreshedToken =
      accessToken &&
      originalRequest.headers.get('Authorization') !== 'Bearer ' + accessToken
        ? accessToken
        : await refreshAccessToken()

    if (!refreshedToken || retryEpoch !== sessionEpoch) {
      if (retryEpoch === sessionEpoch) {
        onSessionExpired?.()
      }
      return Promise.reject(error)
    }

    attachBearerHeader(originalRequest, refreshedToken)
    originalRequest._sessionEpoch = sessionEpoch
    return apiClient(originalRequest)
  },
)
