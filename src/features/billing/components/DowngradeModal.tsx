import { useEffect, useRef } from 'react'
import { FormAlert } from '../../auth/components/FormAlert.tsx'
import { formatBillingDate, PLAN_META } from '../services/formatters.ts'
import type { SubscriptionPlanId } from '../types/billing.ts'

interface DowngradeModalProps {
  open: boolean
  currentPlan: SubscriptionPlanId
  currentPeriodEnd: string | null
  isPending: boolean
  errorMessage: string | null
  onCancel: () => void
  onConfirm: () => void
}

export function DowngradeModal({
  open,
  currentPlan,
  currentPeriodEnd,
  isPending,
  errorMessage,
  onCancel,
  onConfirm,
}: DowngradeModalProps) {
  const cancelButtonRef = useRef<HTMLButtonElement | null>(null)

  useEffect(() => {
    if (!open) return

    cancelButtonRef.current?.focus()

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !isPending) {
        onCancel()
      }
    }

    document.addEventListener('keydown', handleKeyDown)
    return () => {
      document.removeEventListener('keydown', handleKeyDown)
    }
  }, [open, isPending, onCancel])

  if (!open) return null

  const planName = PLAN_META[currentPlan]?.name ?? currentPlan

  return (
    <div
      className="fp-modal-backdrop"
      role="presentation"
      onClick={(event) => {
        if (event.target === event.currentTarget && !isPending) {
          onCancel()
        }
      }}
    >
      <div
        className="fp-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="downgrade-modal-title"
        aria-describedby="downgrade-modal-desc"
      >
        <h2 id="downgrade-modal-title" className="fp-modal__title">
          Downgrade to Free plan?
        </h2>

        <p id="downgrade-modal-desc" className="fp-modal__text">
          You are about to downgrade your workspace from{' '}
          <strong>{planName}</strong> to the <strong>Free</strong> plan. Please
          review before confirming:
        </p>

        <ul className="fp-modal__bullets">
          <li>
            Only the oldest active website stays active. Other sites are paused
            and their reports are kept.
          </li>
          <li>
            <strong>Paid access ends immediately.</strong> Your limits and AI
            features will revert to the Free tier right away.
          </li>
          <li>
            <strong>No automatic refund</strong> is issued for any remaining
            time
            {currentPeriodEnd
              ? ` (current period ends ${formatBillingDate(currentPeriodEnd)})`
              : ''}
            .
          </li>
        </ul>

        {errorMessage && <FormAlert variant="error" message={errorMessage} />}

        <div className="fp-modal__actions">
          <button
            ref={cancelButtonRef}
            type="button"
            className="fp-btn fp-btn--secondary"
            onClick={onCancel}
            disabled={isPending}
          >
            Keep {planName} plan
          </button>

          <button
            type="button"
            className="fp-btn fp-btn--danger"
            onClick={onConfirm}
            disabled={isPending}
          >
            {isPending ? (
              <>
                <span className="fp-spinner" aria-hidden="true" />
                Downgrading…
              </>
            ) : (
              'Confirm downgrade'
            )}
          </button>
        </div>
      </div>
    </div>
  )
}
