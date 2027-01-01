import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { FullPageLoader } from '../components/FullPageLoader.tsx'
import { useAuth } from '../features/auth/hooks/useAuth.ts'
import { buildLocationFromPath } from '../features/auth/services/redirect.ts'

export function ProtectedRoute() {
  const { isAuthenticated, isLoading } = useAuth()
  const location = useLocation()

  if (isLoading) {
    return <FullPageLoader message="Verifying your session…" />
  }

  if (!isAuthenticated) {
    return (
      <Navigate
        to="/login"
        replace
        state={{ from: buildLocationFromPath(location) }}
      />
    )
  }

  return <Outlet />
}
