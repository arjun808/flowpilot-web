import { apiClient } from '../../../api/client.ts'
import type { ApiSuccessResponse } from '../../../api/types.ts'
import type {
  CheckoutOrderRequest,
  CheckoutOrderResponse,
  RawPlanEntry,
  RawPlansPayload,
  SubscriptionPlan,
  SubscriptionPlanId,
  UserSubscription,
} from '../types/billing.ts'
import { isPlanId, PLAN_ORDER } from './formatters.ts'

function normalizePlanEntry(
  id: SubscriptionPlanId,
  entry: RawPlanEntry,
): SubscriptionPlan {
  return {
    id,
    websiteLimit: entry.websiteLimit ?? null,
    auditIntervalMinutes: entry.auditIntervalMinutes,
    aiEnabled: Boolean(entry.aiEnabled),
    priority: entry.priority,
    priceInPaise: Number(entry.priceInPaise),
  }
}

export async function fetchSubscriptionPlans(): Promise<SubscriptionPlan[]> {
  const response = await apiClient.get<ApiSuccessResponse<RawPlansPayload>>(
    '/subscriptions/plans',
  )
  const payload = response.data?.data

  if (!payload) {
    return []
  }

  if (Array.isArray(payload)) {
    const normalized: SubscriptionPlan[] = []
    for (const item of payload) {
      const candidate = (item.id ?? item.plan ?? item.name ?? '').toLowerCase()
      if (isPlanId(candidate)) {
        normalized.push(normalizePlanEntry(candidate, item))
      }
    }
    return normalized.sort(
      (a, b) => PLAN_ORDER.indexOf(a.id) - PLAN_ORDER.indexOf(b.id),
    )
  }

  const plans: SubscriptionPlan[] = []
  for (const planId of PLAN_ORDER) {
    const entry = payload[planId]
    if (entry) {
      plans.push(normalizePlanEntry(planId, entry))
    }
  }
  return plans
}

export async function fetchMySubscription(): Promise<UserSubscription> {
  const response =
    await apiClient.get<ApiSuccessResponse<UserSubscription>>(
      '/subscriptions/me',
    )
  const subscription = response.data?.data
  if (!subscription || typeof subscription.plan !== 'string') {
    throw new Error('Unable to load subscription details.')
  }
  return subscription
}

export async function createCheckoutOrder(
  payload: CheckoutOrderRequest,
): Promise<CheckoutOrderResponse> {
  const response = await apiClient.post<
    ApiSuccessResponse<CheckoutOrderResponse>
  >('/subscriptions/checkout', payload)

  const order = response.data?.data
  if (
    !order ||
    typeof order.orderId !== 'string' ||
    !order.orderId.trim() ||
    typeof order.keyId !== 'string' ||
    !order.keyId.trim() ||
    typeof order.amount !== 'number' ||
    typeof order.currency !== 'string'
  ) {
    throw new Error('Invalid checkout order received from the server.')
  }

  return order
}

export async function downgradeToFreePlan(): Promise<UserSubscription> {
  const response = await apiClient.post<ApiSuccessResponse<UserSubscription>>(
    '/subscriptions/downgrade',
  )
  const subscription = response.data?.data
  if (!subscription || typeof subscription.plan !== 'string') {
    throw new Error('Unable to confirm downgrade response.')
  }
  return subscription
}
