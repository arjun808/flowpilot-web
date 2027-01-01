import {
  formatAuditInterval,
  formatBillingDate,
  formatPriority,
  formatSubscriptionStatus,
  formatWebsiteLimit,
  getStatusBadgeClass,
  PLAN_META,
} from '../services/formatters.ts'
import type { UserSubscription } from '../types/billing.ts'

interface CurrentSubscriptionCardProps {
  subscription: UserSubscription
  isRefreshing: boolean
  isDowngrading: boolean
  isCheckoutBusy: boolean
  onRefresh: () => void
  onRequestDowngrade: () => void
}

export function CurrentSubscriptionCard({
  subscription,
  isRefreshing,
  isDowngrading,
  isCheckoutBusy,
  onRefresh,
  onRequestDowngrade,
}: CurrentSubscriptionCardProps) {
  const planMeta = PLAN_META[subscription.plan] ?? {
    name: subscription.plan.toUpperCase(),
  }
  const isPaidPlan = subscription.plan !== 'free'

  return (
    <section
      className="fp-sub-card"
      aria-labelledby="current-subscription-heading"
    >
      <div className="fp-sub-card__top">
        <div>
          <p id="current-subscription-heading" className="fp-kv__label">
            Current Subscription
          </p>
          <div className="fp-sub-card__plan-row">
            <h2 className="fp-sub-card__plan-name">{planMeta.name} Plan</h2>
            <span className={getStatusBadgeClass(subscription.status)}>
              {formatSubscriptionStatus(subscription.status)}
            </span>
          </div>
        </div>

        <div className="fp-sub-card__actions">
          <button
            type="button"
            className="fp-btn fp-btn--secondary fp-btn--sm"
            onClick={onRefresh}
            disabled={isRefreshing}
          >
            {isRefreshing ? (
              <>
                <span className="fp-spinner" aria-hidden="true" />
                Refreshing…
              </>
            ) : (
              'Refresh status'
            )}
          </button>

          {isPaidPlan && (
            <button
              type="button"
              className="fp-btn fp-btn--danger-outline fp-btn--sm"
              onClick={onRequestDowngrade}
              disabled={isDowngrading || isCheckoutBusy}
            >
              Downgrade to Free
            </button>
          )}
        </div>
      </div>

      <div className="fp-sub-card__limits">
        <div className="fp-limit-tile">
          <p className="fp-limit-tile__label">Website Limit</p>
          <p className="fp-limit-tile__value">
            {formatWebsiteLimit(subscription.limits.websiteLimit)}
          </p>
        </div>

        <div className="fp-limit-tile">
          <p className="fp-limit-tile__label">Audit Interval</p>
          <p className="fp-limit-tile__value">
            {formatAuditInterval(subscription.limits.auditIntervalMinutes)}
          </p>
        </div>

        <div className="fp-limit-tile">
          <p className="fp-limit-tile__label">AI Insights</p>
          <p className="fp-limit-tile__value">
            {subscription.limits.aiEnabled ? 'Enabled' : 'Not included'}
          </p>
        </div>

        <div className="fp-limit-tile">
          <p className="fp-limit-tile__label">Queue Priority</p>
          <p className="fp-limit-tile__value">
            {formatPriority(subscription.limits.priority)}
          </p>
        </div>
      </div>

      <div className="fp-sub-card__meta">
        <span>
          <strong>
            {isPaidPlan ? 'Access valid until:' : 'Billing period:'}
          </strong>{' '}
          {formatBillingDate(subscription.currentPeriodEnd)}
        </span>
        <span>
          {isPaidPlan
            ? '30-day access · Manual renewal (no auto-debit)'
            : 'Free forever · Upgrade anytime'}
        </span>
      </div>
    </section>
  )
}
