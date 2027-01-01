import { Link } from 'react-router-dom'
import { BrandLogo } from '../components/BrandLogo.tsx'

export function NotFoundPage() {
  return (
    <div className="fp-status-page">
      <section className="fp-status-card" aria-labelledby="not-found-title">
        <BrandLogo to="/dashboard" />
        <span className="fp-status-card__code">404 · Not found</span>
        <h1 id="not-found-title" className="fp-status-card__title">
          Page not found
        </h1>
        <p className="fp-status-card__text">
          The page you are looking for does not exist or may have been moved.
        </p>
        <div className="fp-status-card__actions">
          <Link to="/dashboard" className="fp-btn fp-btn--primary">
            Go to Dashboard
          </Link>
          <Link to="/login" className="fp-btn fp-btn--secondary">
            Sign in
          </Link>
        </div>
      </section>
    </div>
  )
}
