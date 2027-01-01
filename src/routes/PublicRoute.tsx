import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { FullPageLoader } from '../components/FullPageLoader.tsx'
import { useAuth } from '../features/auth/hooks/useAuth.ts'
import { getSafeRedirectPath } from '../features/auth/services/redirect.ts'

interface PublicRouteState {
  from?: unknown
}

export function PublicRoute() {
  const { isAuthenticated, isLoading } = useAuth()
  const location = useLocation()

  if (isLoading) {
    return <FullPageLoader message="Loading FlowPilot…" />
  }

  if (isAuthenticated) {
    const state = location.state as PublicRouteState | null
    const destination = getSafeRedirectPath(state?.from, '/dashboard')
    return <Navigate to={destination} replace />
  }

  return <Outlet />
}
