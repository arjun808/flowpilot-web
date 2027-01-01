import { Link } from 'react-router-dom'

interface BrandLogoProps {
  inverse?: boolean
  to?: string
}

export function BrandLogo({ inverse = false, to }: BrandLogoProps) {
  const content = (
    <>
      <span className="fp-brand__mark" aria-hidden="true">
        <svg
          width="18"
          height="18"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.4"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M4 17l6-6 4 4 6-8" />
          <path d="M15 7h5v5" />
        </svg>
      </span>
      <span>FlowPilot</span>
    </>
  )

  const className = inverse ? 'fp-brand fp-brand--inverse' : 'fp-brand'

  if (to) {
    return (
      <Link to={to} className={className} aria-label="FlowPilot home">
        {content}
      </Link>
    )
  }

  return <span className={className}>{content}</span>
}
