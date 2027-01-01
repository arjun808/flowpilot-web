import { useQuery } from '@tanstack/react-query'
import { fetchCurrentUser } from '../services/authApi.ts'
import type { AuthUser } from '../types/auth.ts'

export const authQueryKeys = {
  all: ['auth'] as const,
  me: ['auth', 'me'] as const,
}

interface UseCurrentUserQueryOptions {
  enabled: boolean
}

export function useCurrentUserQuery({ enabled }: UseCurrentUserQueryOptions) {
  return useQuery<AuthUser>({
    queryKey: authQueryKeys.me,
    queryFn: fetchCurrentUser,
    enabled,
    retry: false,
    staleTime: 1000 * 60 * 5,
    gcTime: 1000 * 60 * 10,
    refetchOnWindowFocus: false,
  })
}
