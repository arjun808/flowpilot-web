export type SubscriptionPlanId = 'free' | 'pro' | 'business'
export type PaidPlanId = 'pro' | 'business'

export type SubscriptionStatus =
  | 'active'
  | 'inactive'
  | 'trialing'
  | 'past_due'
  | 'cancelled'
  | 'canceled'
  | 'expired'
  | (string & {})

export interface PlanLimits {
  websiteLimit: number | null
  auditIntervalMinutes: number
  aiEnabled: boolean
  priority: string | number
}

export interface SubscriptionPlan extends PlanLimits {
  id: SubscriptionPlanId
  priceInPaise: number
}

export interface UserSubscription {
  plan: SubscriptionPlanId
  status: SubscriptionStatus
  currentPeriodEnd: string | null
  limits: PlanLimits
}

export interface CheckoutOrderRequest {
  plan: PaidPlanId
}

export interface CheckoutOrderResponse {
  orderId: string
  amount: number
  currency: string
  keyId: string
}

/**
 * Raw API shapes allowed for GET /subscriptions/plans:
 * either a keyed map `{ free, pro, business }` or an array of plan entries.
 */
export interface RawPlanEntry extends PlanLimits {
  id?: SubscriptionPlanId
  plan?: SubscriptionPlanId
  name?: string
  priceInPaise: number
}

export type RawPlansPayload =
  | Record<SubscriptionPlanId, RawPlanEntry>
  | RawPlanEntry[]

/**
 * Razorpay Standard Checkout types (https://checkout.razorpay.com/v1/checkout.js).
 */
export interface RazorpayPaymentSuccessResponse {
  razorpay_payment_id: string
  razorpay_order_id: string
  razorpay_signature: string
}

export interface RazorpayPaymentFailedResponse {
  error?: {
    code?: string
    description?: string
    source?: string
    step?: string
    reason?: string
  }
}

export interface RazorpayOptions {
  key: string
  amount: number
  currency: string
  order_id: string
  name: string
  description?: string
  prefill?: {
    name?: string
    email?: string
  }
  theme?: {
    color?: string
  }
  notes?: Record<string, string>
  handler: (response: RazorpayPaymentSuccessResponse) => void
  modal?: {
    ondismiss?: () => void
    confirm_close?: boolean
    escape?: boolean
  }
}

export interface RazorpayInstance {
  open: () => void
  close: () => void
  on: (
    event: 'payment.failed',
    handler: (response: RazorpayPaymentFailedResponse) => void,
  ) => void
}

export type RazorpayConstructor = new (
  options: RazorpayOptions,
) => RazorpayInstance

declare global {
  interface Window {
    Razorpay?: RazorpayConstructor
  }
}
