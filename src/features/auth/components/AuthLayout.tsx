import type { ReactNode } from 'react'
import { BrandLogo } from '../../../components/BrandLogo.tsx'
import '../auth.css'

interface AuthLayoutProps {
  title: string
  subtitle: string
  footer?: ReactNode
  children: ReactNode
}

const HIGHLIGHTS = [
  'Automated performance, SEO, and accessibility checks',
  'Prioritized remediation reports built for engineering teams',
  'Session-hardened authentication with HttpOnly cookie rotation',
]

export function AuthLayout({
  title,
  subtitle,
  footer,
  children,
}: AuthLayoutProps) {
  return (
    <div className="fp-auth">
      <aside className="fp-auth__brand-panel" aria-label="About FlowPilot">
        <div className="fp-auth__brand-top">
          <BrandLogo inverse to="/login" />
        </div>

        <div className="fp-auth__brand-content">
          <span className="fp-auth__eyebrow">AI Website Auditing</span>
          <h2 className="fp-auth__headline">
            Ship faster, healthier websites with confidence.
          </h2>
          <p className="fp-auth__lead">
            FlowPilot helps product and engineering teams uncover conversion,
            speed, and usability bottlenecks before your customers do.
          </p>

          <ul className="fp-auth__highlights">
            {HIGHLIGHTS.map((text) => (
              <li key={text} className="fp-auth__highlight">
                <span className="fp-auth__highlight-icon" aria-hidden="true">
                  <svg
                    width="12"
                    height="12"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="3"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <path d="M20 6L9 17l-5-5" />
                  </svg>
                </span>
                <span>{text}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="fp-auth__brand-footer">
          <span>© {new Date().getFullYear()} FlowPilot</span>
          <span aria-hidden="true">·</span>
          <span>Secure Workspace Access</span>
        </div>
      </aside>

      <main className="fp-auth__form-panel">
        <div className="fp-auth__mobile-brand">
          <BrandLogo to="/login" />
        </div>

        <section className="fp-auth__card" aria-labelledby="auth-page-title">
          <header className="fp-auth__header">
            <h1 id="auth-page-title" className="fp-auth__title">
              {title}
            </h1>
            <p className="fp-auth__subtitle">{subtitle}</p>
          </header>

          {children}

          {footer && <div className="fp-auth__footer">{footer}</div>}
        </section>

        <p className="fp-auth__note">
          Access tokens are held strictly in memory and never stored in browser
          storage.
        </p>
      </main>
    </div>
  )
}
