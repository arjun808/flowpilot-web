import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { FullPageLoader } from '../components/FullPageLoader.tsx'
import { useAuth } from '../features/auth/hooks/useAuth.ts'
import { buildLocationFromPath } from '../features/auth/services/redirect.ts'
import type { UserRole } from '../features/auth/types/auth.ts'
import { ForbiddenPage } from '../pages/ForbiddenPage.tsx'

interface RoleProtectedRouteProps {
  allowedRoles: readonly UserRole[]
}

export function RoleProtectedRoute({ allowedRoles }: RoleProtectedRouteProps) {
  const { user, isAuthenticated, isLoading } = useAuth()
  const location = useLocation()

  if (isLoading) {
    return <FullPageLoader message="Checking permissions…" />
  }

  if (!isAuthenticated || !user) {
    return (
      <Navigate
        to="/login"
        replace
        state={{ from: buildLocationFromPath(location) }}
      />
    )
  }

  if (!allowedRoles.includes(user.role)) {
    return <ForbiddenPage />
  }

  return <Outlet />
}
