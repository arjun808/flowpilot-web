import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react'
import { useQueryClient } from '@tanstack/react-query'
import {
  clearSessionToken,
  getSessionEpoch,
  hasAccessToken,
  refreshAccessToken,
  setAccessToken,
  setOnSessionExpired,
  subscribeTokenPresence,
} from '../../../api/client.ts'
import { isHttpStatus } from '../../../api/errors.ts'
import {
  authQueryKeys,
  useCurrentUserQuery,
} from '../hooks/useCurrentUser.ts'
import { fetchCurrentUser } from '../services/authApi.ts'
import type { AuthContextValue, AuthUser } from '../types/auth.ts'
import { AuthContext } from './AuthContext.ts'

interface AuthProviderProps {
  children: ReactNode
}

export function AuthProvider({ children }: AuthProviderProps) {
  const queryClient = useQueryClient()
  const [isInitializing, setIsInitializing] = useState(true)
  const [hasToken, setHasToken] = useState(() => hasAccessToken())
  const startupPromiseRef = useRef<Promise<void> | null>(null)

  const clearAuthState = useCallback(async () => {
    clearSessionToken()
    await queryClient.cancelQueries()
    queryClient.clear()
  }, [queryClient])

  // Keep React aware of token presence (never storing the raw JWT string in React state).
  useEffect(() => {
    return subscribeTokenPresence((present) => {
      setHasToken(present)
    })
  }, [])

  // Register global handler for unrecoverable 401 refresh failures.
  useEffect(() => {
    setOnSessionExpired(() => {
      clearSessionToken()
      void queryClient.cancelQueries()
      queryClient.clear()
    })

    return () => {
      setOnSessionExpired(null)
    }
  }, [queryClient])

  // Attempt silent refresh once on initial app mount (Safe under React StrictMode).
  useEffect(() => {
    let active = true

    if (!startupPromiseRef.current) {
      startupPromiseRef.current = (async () => {
        await refreshAccessToken()
      })()
    }

    startupPromiseRef.current.finally(() => {
      if (active) {
        setIsInitializing(false)
      }
    })

    return () => {
      active = false
    }
  }, [])

  // Single source of truth for the authenticated user profile.
  const currentUserQuery = useCurrentUserQuery({
    enabled: !isInitializing && hasToken,
  })

  // If /auth/me rejects with 401 or 403, clear session cleanly.
  useEffect(() => {
    if (
      currentUserQuery.isError &&
      (isHttpStatus(currentUserQuery.error, 401) ||
        isHttpStatus(currentUserQuery.error, 403))
    ) {
      void clearAuthState()
    }
  }, [currentUserQuery.isError, currentUserQuery.error, clearAuthState])

  const establishSession = useCallback(
    async (accessToken: string, expectedEpoch?: number): Promise<AuthUser> => {
      const targetEpoch = expectedEpoch ?? getSessionEpoch()

      if (!setAccessToken(accessToken, targetEpoch)) {
        throw new Error('Session changed before sign-in completed. Please try again.')
      }

      try {
        const user = await queryClient.fetchQuery({
          queryKey: authQueryKeys.me,
          queryFn: fetchCurrentUser,
          staleTime: 0,
        })

        // Guard against a logout racing with the /auth/me call.
        if (targetEpoch !== getSessionEpoch()) {
          await clearAuthState()
          throw new Error('Session was ended before sign-in completed.')
        }

        queryClient.setQueryData(authQueryKeys.me, user)
        return user
      } catch (error) {
        if (targetEpoch === getSessionEpoch()) {
          clearSessionToken()
          queryClient.removeQueries({ queryKey: authQueryKeys.me })
        }
        throw error
      }
    },
    [clearAuthState, queryClient],
  )

  const retrySession = useCallback(async () => {
    const token = await refreshAccessToken()
    if (token) {
      await queryClient.refetchQueries({ queryKey: authQueryKeys.me })
    }
  }, [queryClient])

  const user = hasToken ? (currentUserQuery.data ?? null) : null
  const isAuthenticated = Boolean(hasToken && currentUserQuery.data)
  const isLoading = isInitializing || (hasToken && currentUserQuery.isPending)

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      isAuthenticated,
      isInitializing,
      isLoading,
      isUserError: hasToken && currentUserQuery.isError,
      userError: currentUserQuery.error,
      establishSession,
      clearAuthState,
      retrySession,
    }),
    [
      user,
      isAuthenticated,
      isInitializing,
      isLoading,
      hasToken,
      currentUserQuery.isError,
      currentUserQuery.error,
      establishSession,
      clearAuthState,
      retrySession,
    ],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
