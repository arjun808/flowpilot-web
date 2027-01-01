import {
  formatAuditInterval,
  formatInrFromPaise,
  formatPriority,
  formatWebsiteLimit,
  PLAN_META,
} from '../services/formatters.ts'
import type {
  PaidPlanId,
  SubscriptionPlan,
  SubscriptionPlanId,
} from '../types/billing.ts'

interface PlanCardProps {
  plan: SubscriptionPlan
  currentPlan: SubscriptionPlanId | null
  activeCheckoutPlan: PaidPlanId | null
  isCheckoutBusy: boolean
  isDowngrading: boolean
  onSelectPaidPlan: (planId: PaidPlanId) => void
  onRequestDowngrade: () => void
}

function CheckIcon({ included }: { included: boolean }) {
  return (
    <span
      className={
        included
          ? 'fp-plan-card__check'
          : 'fp-plan-card__check fp-plan-card__check--off'
      }
      aria-hidden="true"
    >
      {included ? (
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
      ) : (
        <svg
          width="11"
          height="11"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.6"
          strokeLinecap="round"
        >
          <line x1="6" y1="12" x2="18" y2="12" />
        </svg>
      )}
    </span>
  )
}

export function PlanCard({
  plan,
  currentPlan,
  activeCheckoutPlan,
  isCheckoutBusy,
  isDowngrading,
  onSelectPaidPlan,
  onRequestDowngrade,
}: PlanCardProps) {
  const meta = PLAN_META[plan.id]
  const isCurrent = currentPlan === plan.id
  const isFree = plan.id === 'free'
  const isCurrentPaid = currentPlan !== null && currentPlan !== 'free'
  const isThisPlanLoading = activeCheckoutPlan === plan.id

  const cardClassName = [
    'fp-plan-card',
    isCurrent ? 'fp-plan-card--current' : '',
    meta.badge && !isCurrent ? 'fp-plan-card--popular' : '',
  ]
    .filter(Boolean)
    .join(' ')

  return (
    <article
      className={cardClassName}
      aria-label={`${meta.name} plan${isCurrent ? ' (current plan)' : ''}`}
    >
      <div className="fp-plan-card__head">
        <h3 className="fp-plan-card__name">{meta.name}</h3>
        {isCurrent ? (
          <span className="fp-badge fp-badge--primary">Current plan</span>
        ) : meta.badge ? (
          <span className="fp-badge fp-badge--admin">{meta.badge}</span>
        ) : null}
      </div>

      <p className="fp-plan-card__tagline">{meta.tagline}</p>

      <div className="fp-plan-card__price-row">
        <span className="fp-plan-card__price">
          {formatInrFromPaise(plan.priceInPaise)}
        </span>
        <span className="fp-plan-card__period">
          {isFree ? '/ forever' : '/ 30 days'}
        </span>
      </div>

      <ul className="fp-plan-card__features">
        <li className="fp-plan-card__feature">
          <CheckIcon included />
          <span>{formatWebsiteLimit(plan.websiteLimit)}</span>
        </li>
        <li className="fp-plan-card__feature">
          <CheckIcon included />
          <span>Audits {formatAuditInterval(plan.auditIntervalMinutes).toLowerCase()}</span>
        </li>
        <li
          className={
            plan.aiEnabled
              ? 'fp-plan-card__feature'
              : 'fp-plan-card__feature fp-plan-card__feature--muted'
          }
        >
          <CheckIcon included={plan.aiEnabled} />
          <span>
            {plan.aiEnabled
              ? 'AI recommendations enabled'
              : 'AI recommendations not included'}
          </span>
        </li>
        <li className="fp-plan-card__feature">
          <CheckIcon included />
          <span>{formatPriority(plan.priority)} queue priority</span>
        </li>
      </ul>

      <div className="fp-plan-card__action">
        {isCurrent ? (
          <button
            type="button"
            className="fp-btn fp-btn--secondary fp-btn--block"
            disabled
          >
            Current plan
          </button>
        ) : isFree ? (
          <button
            type="button"
            className="fp-btn fp-btn--danger-outline fp-btn--block"
            disabled={!isCurrentPaid || isDowngrading || isCheckoutBusy}
            onClick={onRequestDowngrade}
          >
            {isDowngrading ? (
              <>
                <span className="fp-spinner" aria-hidden="true" />
                Downgrading…
              </>
            ) : (
              'Downgrade to Free'
            )}
          </button>
        ) : (
          <button
            type="button"
            className="fp-btn fp-btn--primary fp-btn--block"
            disabled={isCheckoutBusy || isDowngrading}
            onClick={() => onSelectPaidPlan(plan.id as PaidPlanId)}
          >
            {isThisPlanLoading ? (
              <>
                <span className="fp-spinner" aria-hidden="true" />
                Opening checkout…
              </>
            ) : currentPlan === 'free' ? (
              `Upgrade to ${meta.name}`
            ) : (
              `Switch to ${meta.name}`
            )}
          </button>
        )}

        <span className="fp-plan-card__footnote">
          {isFree
            ? 'No payment required'
            : 'TEST MODE · 30-day manual renewal'}
        </span>
      </div>
    </article>
  )
}
