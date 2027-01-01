import { lazy, Suspense } from 'react'
import { FullPageLoader } from '../components/FullPageLoader'

import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'

import { NotFoundPage } from '../pages/NotFoundPage.tsx'
import { ProtectedRoute } from './ProtectedRoute.tsx'
import { PublicRoute } from './PublicRoute.tsx'
import { RoleProtectedRoute } from './RoleProtectedRoute.tsx'

const Websites = lazy(() =>
  import('../features/websites/Websites').then((m) => ({
    default: m.Websites,
  })),
)
const WebsiteDetail = lazy(() => import('../features/websites/WebsiteDetail'))
const History = lazy(() =>
  import('../features/audits/History').then((m) => ({ default: m.History })),
)
const Details = lazy(() =>
  import('../features/audits/Details').then((m) => ({ default: m.Details })),
)
const ForgotPasswordPage = lazy(() =>
  import('../features/auth/pages/ForgotPasswordPage.tsx').then((m) => ({
    default: m.ForgotPasswordPage,
  })),
)
const LoginPage = lazy(() =>
  import('../features/auth/pages/LoginPage.tsx').then((m) => ({
    default: m.LoginPage,
  })),
)
const RegisterPage = lazy(() =>
  import('../features/auth/pages/RegisterPage.tsx').then((m) => ({
    default: m.RegisterPage,
  })),
)
const ResetPasswordPage = lazy(() =>
  import('../features/auth/pages/ResetPasswordPage.tsx').then((m) => ({
    default: m.ResetPasswordPage,
  })),
)
const BillingPage = lazy(() =>
  import('../features/billing/pages/BillingPage.tsx').then((m) => ({
    default: m.BillingPage,
  })),
)
const AdminPage = lazy(() =>
  import('../features/admin/AdminPage.tsx').then((m) => ({
    default: m.AdminPage,
  })),
)
const DashboardPage = lazy(() =>
  import('../features/dashboard/DashboardPage.tsx').then((m) => ({
    default: m.DashboardPage,
  })),
)
export function AppRouter() {
  return (
    <BrowserRouter>
      <Suspense fallback={<FullPageLoader message="Loading…" />}>
        <Routes>
          <Route path="/" element={<Navigate to="/dashboard" replace />} />

          {/* Guest-only auth routes */}
          <Route element={<PublicRoute />}>
            <Route path="/login" element={<LoginPage />} />
            <Route path="/register" element={<RegisterPage />} />
          </Route>

          {/* Accessible regardless of current session */}
          <Route path="/forgot-password" element={<ForgotPasswordPage />} />
          <Route path="/reset-password" element={<ResetPasswordPage />} />

          {/* Authenticated routes */}
          <Route element={<ProtectedRoute />}>
            <Route path="/dashboard" element={<DashboardPage />} />
            <Route path="/websites/:websiteId" element={<WebsiteDetail />} />
            <Route path="/websites" element={<Websites />} />
            <Route path="/audits" element={<History />} />
            <Route path="/audits/:auditId" element={<Details />} />
            <Route path="/billing" element={<BillingPage />} />

            {/* Admin-only routes (authorization is enforced by the backend) */}
            <Route element={<RoleProtectedRoute allowedRoles={['admin']} />}>
              <Route path="/admin" element={<AdminPage />} />
            </Route>
          </Route>

          {/* Catch-all 404 */}
          <Route path="*" element={<NotFoundPage />} />
        </Routes>
      </Suspense>
    </BrowserRouter>
  )
}
