export type UserRole = 'user' | 'admin'

export interface AuthUser {
  id: string
  name: string
  email: string
  role: UserRole
}

export interface AccessTokenPayload {
  accessToken: string
}

export interface RegisterRequest {
  name: string
  email: string
  password: string
}

export interface LoginRequest {
  email: string
  password: string
}

export interface ForgotPasswordRequest {
  email: string
}

export interface ResetPasswordRequest {
  token: string
  newPassword: string
}

export interface AuthContextValue {
  user: AuthUser | null
  isAuthenticated: boolean
  isInitializing: boolean
  isLoading: boolean
  isUserError: boolean
  userError: unknown
  establishSession: (
    accessToken: string,
    expectedEpoch?: number,
  ) => Promise<AuthUser>
  clearAuthState: () => Promise<void>
  retrySession: () => Promise<void>
}
