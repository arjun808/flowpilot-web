import { Link } from 'react-router-dom'
import { BrandLogo } from '../components/BrandLogo.tsx'

export function ForbiddenPage() {
  return (
    <div className="fp-status-page">
      <section className="fp-status-card" aria-labelledby="forbidden-title">
        <BrandLogo to="/dashboard" />
        <span className="fp-status-card__code">403 · Access denied</span>
        <h1 id="forbidden-title" className="fp-status-card__title">
          Administrator access required
        </h1>
        <p className="fp-status-card__text">
          Your account does not have permission to view this page. If you think
          this is a mistake, contact your FlowPilot workspace administrator.
        </p>
        <div className="fp-status-card__actions">
          <Link to="/dashboard" className="fp-btn fp-btn--primary">
            Return to Dashboard
          </Link>
        </div>
      </section>
    </div>
  )
}
