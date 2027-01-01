import {
  LayoutDashboard,
  Globe,
  History,
  CreditCard,
  Shield,
  LogOut,
} from 'lucide-react'
import { Link } from 'react-router-dom'
import { useSubscriptionQuery } from '../features/billing/hooks/useBilling'
import './workspace.css'
import type { ReactNode } from 'react'
import { NavLink, useNavigate } from 'react-router-dom'
import { useAuth } from '../features/auth/hooks/useAuth.ts'
import { useLogoutMutation } from '../features/auth/hooks/useAuthMutations.ts'
import { BrandLogo } from './BrandLogo.tsx'

interface AppShellProps {
  children: ReactNode
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean)
  if (parts.length === 0) return 'U'
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase()
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase()
}

function getNavLinkClass({ isActive }: { isActive: boolean }): string {
  return isActive ? 'fp-nav__link fp-nav__link--active' : 'fp-nav__link'
}

export function AppShell({ children }: AppShellProps) {
  const { user } = useAuth()
  const navigate = useNavigate()
  const logoutMutation = useLogoutMutation()

  const handleLogout = () => {
    logoutMutation.mutate(undefined, {
      onSettled: () => {
        navigate('/login', { replace: true })
      },
    })
  }

  const subscription = useSubscriptionQuery()
  const plan = subscription.data?.plan
  const navItems = (
    <>
      {[
        { to: '/dashboard', label: 'Overview', icon: LayoutDashboard },
        { to: '/websites', label: 'Websites', icon: Globe },
        { to: '/audits', label: 'Audit history', icon: History },
        { to: '/billing', label: 'Subscription', icon: CreditCard },
        ...(user?.role === 'admin'
          ? [{ to: '/admin', label: 'Admin', icon: Shield }]
          : []),
      ].map(({ to, label, icon: Icon }) => (
        <NavLink key={to} to={to} className={getNavLinkClass}>
          <Icon size={18} />
          {label}
        </NavLink>
      ))}
    </>
  )
  const profile = (
    <div className="profile">
      <Link to="/billing" className="plan">
        {plan ? plan + ' plan' : subscription.isError ? 'Check plan' : '…'}
      </Link>
      {user && (
        <>
          <span className="fp-avatar" title={user.email}>
            {getInitials(user.name)}
          </span>
          <strong>{user.name}</strong>
        </>
      )}
      <button
        type="button"
        className="icon"
        onClick={handleLogout}
        disabled={logoutMutation.isPending}
        aria-label="Sign out"
        title="Sign out"
      >
        <LogOut size={18} />
      </button>
    </div>
  )
  return (
    <div className="fp-shell">
      <aside className="fp-sidebar" aria-label="Workspace sidebar">
        <div className="fp-sidebar__top">
          <div className="fp-sidebar__brand">
            <BrandLogo to="/dashboard" />
          </div>

          <nav className="fp-sidebar__nav" aria-label="Primary navigation">
            <span className="fp-sidebar__label">Workspace</span>
            {navItems}
          </nav>
        </div>
      </aside>

      <div className="fp-shell__content">
        <header className="fp-mobile-header">
          <div className="fp-mobile-header__row">
            <BrandLogo to="/dashboard" />
            {profile}
          </div>
          <nav className="fp-mobile-nav" aria-label="Mobile navigation">
            {navItems}
          </nav>
        </header>

        <div className="topbar">
          <span>My workspace</span>
          {profile}
        </div>
        <main className="fp-main">{children}</main>
      </div>
    </div>
  )
}
