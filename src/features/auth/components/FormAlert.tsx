interface FormAlertProps {
  variant: 'error' | 'success' | 'info'
  message: string
}

export function FormAlert({ variant, message }: FormAlertProps) {
  const role = variant === 'error' ? 'alert' : 'status'

  return (
    <div
      className={`fp-alert fp-alert--${variant}`}
      role={role}
      aria-live={variant === 'error' ? 'assertive' : 'polite'}
    >
      <span className="fp-alert__icon" aria-hidden="true">
        {variant === 'error' && (
          <svg
            width="16"
            height="16"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <circle cx="12" cy="12" r="10" />
            <line x1="12" y1="8" x2="12" y2="12" />
            <line x1="12" y1="16" x2="12.01" y2="16" />
          </svg>
        )}
        {variant === 'success' && (
          <svg
            width="16"
            height="16"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <circle cx="12" cy="12" r="10" />
            <path d="M9 12l2 2 4-4" />
          </svg>
        )}
        {variant === 'info' && (
          <svg
            width="16"
            height="16"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <circle cx="12" cy="12" r="10" />
            <line x1="12" y1="16" x2="12" y2="12" />
            <line x1="12" y1="8" x2="12.01" y2="8" />
          </svg>
        )}
      </span>
      <span>{message}</span>
    </div>
  )
}
