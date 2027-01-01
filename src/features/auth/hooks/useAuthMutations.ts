import { useMutation } from '@tanstack/react-query'
import { getAccessToken, getSessionEpoch } from '../../../api/client.ts'
import {
  forgotPassword,
  loginUser,
  logoutUser,
  registerUser,
  resetPassword,
} from '../services/authApi.ts'
import type {
  AuthUser,
  ForgotPasswordRequest,
  LoginRequest,
  RegisterRequest,
  ResetPasswordRequest,
} from '../types/auth.ts'
import { useAuth } from './useAuth.ts'

export function useRegisterMutation() {
  return useMutation<void, unknown, RegisterRequest>({
    mutationFn: registerUser,
    retry: false,
  })
}

export function useLoginMutation() {
  const { establishSession } = useAuth()

  return useMutation<AuthUser, unknown, LoginRequest>({
    mutationFn: async (credentials) => {
      const requestEpoch = getSessionEpoch()
      const { accessToken } = await loginUser(credentials)
      return establishSession(accessToken, requestEpoch)
    },
    retry: false,
  })
}

export function useLogoutMutation() {
  const { clearAuthState } = useAuth()

  return useMutation<void, unknown, void>({
    mutationFn: async () => {
      const token = getAccessToken()
      // Immediately clear in-memory token, bump session epoch, and clear query cache
      // so no in-flight refresh or query can restore the logged-out session.
      await clearAuthState()
      try {
        await logoutUser(token)
      } catch {
        // Local session is already cleared; ignore backend revocation errors (e.g. expired cookie).
      } finally {
        await clearAuthState()
      }
    },
    retry: false,
  })
}

export function useForgotPasswordMutation() {
  return useMutation<void, unknown, ForgotPasswordRequest>({
    mutationFn: forgotPassword,
    retry: false,
  })
}

export function useResetPasswordMutation() {
  return useMutation<void, unknown, ResetPasswordRequest>({
    mutationFn: resetPassword,
    retry: false,
  })
}
