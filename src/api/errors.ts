import axios from 'axios'
import type { ApiErrorEnvelope, ApiFieldError } from './types.ts'

export interface NormalizedApiError {
  status: number | null
  message: string
  code?: string
  fieldErrors?: Record<string, string>
  retryAfterSeconds?: number
}

const DEFAULT_ERROR_MESSAGE = 'Something went wrong. Please try again.'
const NETWORK_ERROR_MESSAGE =
  'Unable to reach the server. Check your connection and try again.'

function extractFieldErrors(
  payload: ApiErrorEnvelope | undefined,
): Record<string, string> | undefined {
  if (!payload) return undefined

  const details =
    payload.errors ??
    (typeof payload.error === 'object' && payload.error !== null
      ? payload.error.details
      : undefined)

  if (!details) return undefined

  const result: Record<string, string> = {}

  if (Array.isArray(details)) {
    for (const item of details as ApiFieldError[]) {
      const key = item.field ?? item.path
      if (key && item.message && !result[key]) {
        result[key] = item.message
      }
    }
  } else if (typeof details === 'object') {
    for (const [key, value] of Object.entries(details)) {
      if (typeof value === 'string' && value.trim()) {
        result[key] = value
      } else if (Array.isArray(value) && typeof value[0] === 'string') {
        result[key] = value[0]
      }
    }
  }

  return Object.keys(result).length > 0 ? result : undefined
}

function parseRetryAfterHeader(value: unknown): number | undefined {
  if (typeof value !== 'string' && typeof value !== 'number') {
    return undefined
  }
  const raw = String(value).trim()
  if (!raw) return undefined

  // Numeric seconds form (e.g. "30")
  if (/^\d+(\.\d+)?$/.test(raw)) {
    const seconds = Math.ceil(Number(raw))
    return Number.isFinite(seconds) && seconds > 0 ? seconds : undefined
  }

  // HTTP-date form (e.g. "Wed, 21 Oct 2015 07:28:00 GMT")
  const targetMs = Date.parse(raw)
  if (!Number.isNaN(targetMs)) {
    const diffSeconds = Math.ceil((targetMs - Date.now()) / 1000)
    return diffSeconds > 0 ? diffSeconds : undefined
  }

  return undefined
}

export function getRetryAfterSeconds(error: unknown): number | null {
  if (!axios.isAxiosError(error) || !error.response) return null
  const headers = error.response.headers
  const raw =
    headers?.['retry-after'] ??
    (typeof headers?.get === 'function' ? headers.get('retry-after') : undefined)
  return parseRetryAfterHeader(raw) ?? null
}

function formatWaitDuration(seconds: number): string {
  if (seconds < 60) {
    return seconds === 1 ? '1 second' : `${seconds} seconds`
  }
  const minutes = Math.ceil(seconds / 60)
  return minutes === 1 ? '1 minute' : `${minutes} minutes`
}

export function normalizeApiError(
  error: unknown,
  fallbackMessage = DEFAULT_ERROR_MESSAGE,
): NormalizedApiError {
  if (axios.isAxiosError<ApiErrorEnvelope>(error)) {
    if (!error.response) {
      return {
        status: null,
        message:
          error.code === 'ECONNABORTED'
            ? 'The request timed out. Please try again.'
            : NETWORK_ERROR_MESSAGE,
        code: error.code,
      }
    }

    const { status, data } = error.response
    const retryAfterSeconds =
      status === 429 ? (getRetryAfterSeconds(error) ?? undefined) : undefined

    const nestedMessage =
      typeof data?.error === 'object' && data.error !== null
        ? data.error.message
        : typeof data?.error === 'string'
          ? data.error
          : undefined

    const baseMessage =
      (typeof data?.message === 'string' && data.message.trim()) ||
      (typeof nestedMessage === 'string' && nestedMessage.trim()) ||
      getDefaultStatusMessage(status, fallbackMessage)

    const message =
      status === 429 && retryAfterSeconds
        ? `Too many requests. Please wait ${formatWaitDuration(retryAfterSeconds)} and try again.`
        : baseMessage

    const code =
      (typeof data?.code === 'string' && data.code) ||
      (typeof data?.error === 'object' && data.error !== null
        ? data.error.code
        : undefined)

    return {
      status,
      message,
      code,
      fieldErrors: extractFieldErrors(data),
      retryAfterSeconds,
    }
  }

  if (error instanceof Error && error.message.trim()) {
    return { status: null, message: error.message }
  }

  return { status: null, message: fallbackMessage }
}

function getDefaultStatusMessage(
  status: number,
  fallbackMessage: string,
): string {
  switch (status) {
    case 400:
      return 'Please check your input and try again.'
    case 401:
      return 'Your session has expired or your credentials are invalid.'
    case 403:
      return 'You do not have permission to perform this action.'
    case 404:
      return 'The requested resource could not be found.'
    case 409:
      return 'An account or resource with these details already exists.'
    case 429:
      return 'Too many requests. Please wait a moment and try again.'
    case 500:
    case 502:
    case 503:
    case 504:
      return 'The server encountered an error. Please try again shortly.'
    default:
      return fallbackMessage
  }
}

export function isHttpStatus(error: unknown, status: number): boolean {
  return axios.isAxiosError(error) && error.response?.status === status
}

export function getApiErrorMessage(
  error: unknown,
  fallbackMessage = DEFAULT_ERROR_MESSAGE,
): string {
  return normalizeApiError(error, fallbackMessage).message
}
