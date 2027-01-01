import { apiClient, refreshClient } from '../../../api/client.ts'
import type { ApiSuccessResponse } from '../../../api/types.ts'
import type {
  AccessTokenPayload,
  AuthUser,
  ForgotPasswordRequest,
  LoginRequest,
  RegisterRequest,
  ResetPasswordRequest,
} from '../types/auth.ts'

export async function registerUser(payload: RegisterRequest): Promise<void> {
  await apiClient.post('/auth/register', payload)
}

export async function loginUser(
  payload: LoginRequest,
): Promise<AccessTokenPayload> {
  const response = await apiClient.post<ApiSuccessResponse<AccessTokenPayload>>(
    '/auth/login',
    payload,
  )
  const accessToken = response.data?.data?.accessToken
  if (typeof accessToken !== 'string' || !accessToken.trim()) {
    throw new Error('Authentication succeeded without an access token.')
  }
  return { accessToken }
}

export async function fetchCurrentUser(): Promise<AuthUser> {
  const response =
    await apiClient.get<ApiSuccessResponse<AuthUser>>('/auth/me')
  const user = response.data?.data
  if (!user || typeof user.id !== 'string' || typeof user.email !== 'string') {
    throw new Error('Unable to load user profile.')
  }
  return user
}

/**
 * Calls POST /auth/logout using the dedicated client without refresh interceptors,
 * passing the captured Bearer token so local state can be cleared immediately.
 */
export async function logoutUser(token: string | null): Promise<void> {
  const headers = token ? { Authorization: `Bearer ${token}` } : undefined
  await refreshClient.post('/auth/logout', undefined, { headers })
}

export async function forgotPassword(
  payload: ForgotPasswordRequest,
): Promise<void> {
  await apiClient.post('/auth/forgot-password', payload)
}

export async function resetPassword(
  payload: ResetPasswordRequest,
): Promise<void> {
  await apiClient.post('/auth/reset-password', payload)
}
