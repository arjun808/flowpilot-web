import type {
  SubscriptionPlanId,
  SubscriptionStatus,
} from '../types/billing.ts'

export const PLAN_ORDER: readonly SubscriptionPlanId[] = [
  'free',
  'pro',
  'business',
]

export const PLAN_META: Record<
  SubscriptionPlanId,
  { name: string; tagline: string; badge?: string }
> = {
  free: {
    name: 'Free',
    tagline: 'Core monitoring to explore FlowPilot on a starter website.',
  },
  pro: {
    name: 'Pro',
    tagline: 'Faster audits and AI recommendations for growing product teams.',
    badge: 'Most popular',
  },
  business: {
    name: 'Business',
    tagline: 'Maximum scale, fastest intervals, and top audit queue priority.',
  },
}

export function formatInrFromPaise(priceInPaise: number): string {
  const rupees = priceInPaise / 100
  const hasDecimals = priceInPaise % 100 !== 0

  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: hasDecimals ? 2 : 0,
    maximumFractionDigits: hasDecimals ? 2 : 0,
  }).format(rupees)
}

export function formatWebsiteLimit(websiteLimit: number | null): string {
  if (websiteLimit === null) return 'Unlimited websites'
  return websiteLimit === 1 ? '1 website' : `Up to ${websiteLimit} websites`
}

export function formatAuditInterval(minutes: number): string {
  if (!Number.isFinite(minutes) || minutes <= 0) return 'Custom interval'
  if (minutes < 60) {
    return minutes === 1 ? 'Every minute' : `Every ${minutes} minutes`
  }
  const hours = minutes / 60
  if (Number.isInteger(hours)) {
    if (hours === 24) return 'Daily (every 24 hours)'
    if (hours > 24 && hours % 24 === 0) {
      return `Every ${hours / 24} days`
    }
    return hours === 1 ? 'Every hour' : `Every ${hours} hours`
  }
  return `Every ${minutes} minutes`
}

export function formatPriority(priority: string | number): string {
  if (typeof priority === 'string') {
    const cleaned = priority.trim()
    if (!cleaned) return 'Standard'
    return cleaned.charAt(0).toUpperCase() + cleaned.slice(1).toLowerCase()
  }

  return priority === 1 ? 'High' : 'Standard'
}

export function formatBillingDate(isoDate: string | null): string {
  if (!isoDate) return 'No expiration'
  const date = new Date(isoDate)
  if (Number.isNaN(date.getTime())) return '—'
  return new Intl.DateTimeFormat('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(date)
}

export function formatSubscriptionStatus(status: SubscriptionStatus): string {
  return status
    .replace(/_/g, ' ')
    .replace(/\b\w/g, (char) => char.toUpperCase())
}

export function getStatusBadgeClass(status: SubscriptionStatus): string {
  const normalized = status.toLowerCase()
  if (normalized === 'active' || normalized === 'trialing') {
    return 'fp-badge fp-badge--success'
  }
  if (normalized === 'past_due' || normalized === 'incomplete') {
    return 'fp-badge fp-badge--warning'
  }
  if (
    normalized === 'cancelled' ||
    normalized === 'canceled' ||
    normalized === 'expired'
  ) {
    return 'fp-badge fp-badge--danger'
  }
  return 'fp-badge fp-badge--neutral'
}

export function isPlanId(value: string): value is SubscriptionPlanId {
  return value === 'free' || value === 'pro' || value === 'business'
}
