import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { isHttpStatus } from '../../../api/errors.ts'
import {
  createCheckoutOrder,
  downgradeToFreePlan,
  fetchMySubscription,
  fetchSubscriptionPlans,
} from '../services/billingApi.ts'
import type {
  CheckoutOrderRequest,
  CheckoutOrderResponse,
  SubscriptionPlan,
  UserSubscription,
} from '../types/billing.ts'

export const billingQueryKeys = {
  all: ['subscriptions'] as const,
  plans: ['subscriptions', 'plans'] as const,
  subscription: ['subscriptions', 'me'] as const,
}

function shouldRetryBillingQuery(
  failureCount: number,
  error: unknown,
): boolean {
  if (
    isHttpStatus(error, 401) ||
    isHttpStatus(error, 403) ||
    isHttpStatus(error, 404) ||
    isHttpStatus(error, 429)
  ) {
    return false
  }
  return failureCount < 1
}

export function usePlansQuery() {
  return useQuery<SubscriptionPlan[]>({
    queryKey: billingQueryKeys.plans,
    queryFn: fetchSubscriptionPlans,
    staleTime: 1000 * 60 * 10,
    refetchOnWindowFocus: false,
    refetchInterval: false,
    retry: shouldRetryBillingQuery,
  })
}

export function useSubscriptionQuery() {
  return useQuery<UserSubscription>({
    queryKey: billingQueryKeys.subscription,
    queryFn: fetchMySubscription,
    staleTime: 15_000,
    refetchOnWindowFocus: true,
    refetchInterval: false,
    retry: shouldRetryBillingQuery,
  })
}

export function useCheckoutMutation() {
  return useMutation<CheckoutOrderResponse, unknown, CheckoutOrderRequest>({
    mutationFn: createCheckoutOrder,
    retry: false,
  })
}

export function useDowngradeMutation() {
  const queryClient = useQueryClient()

  return useMutation<UserSubscription, unknown, void>({
    mutationFn: downgradeToFreePlan,
    retry: false,
    onSuccess: (updatedSubscription) => {
      queryClient.setQueryData(
        billingQueryKeys.subscription,
        updatedSubscription,
      )
      void queryClient.invalidateQueries({
        queryKey: billingQueryKeys.subscription,
      })
    },
  })
}
