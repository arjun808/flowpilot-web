import { BrandLogo } from './BrandLogo.tsx'

interface FullPageLoaderProps {
  message?: string
}

export function FullPageLoader({
  message = 'Restoring your session…',
}: FullPageLoaderProps) {
  return (
    <div className="fp-loader-page" role="status" aria-live="polite">
      <BrandLogo />
      <span className="fp-spinner fp-spinner--lg" aria-hidden="true" />
      <p className="fp-loader-page__text">{message}</p>
    </div>
  )
}
