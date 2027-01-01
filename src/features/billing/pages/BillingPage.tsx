import { useQueryClient } from '@tanstack/react-query'
import { notify } from '../../../lib/ui'
import { useCallback, useEffect, useRef, useState } from 'react'
import {
  getRetryAfterSeconds,
  isHttpStatus,
  normalizeApiError,
} from '../../../api/errors.ts'
import { AppShell } from '../../../components/AppShell.tsx'
import { FormAlert } from '../../auth/components/FormAlert.tsx'
import { useAuth } from '../../auth/hooks/useAuth.ts'
import '../billing.css'
import {
  PlansGridSkeleton,
  SubscriptionSkeleton,
} from '../components/BillingSkeletons.tsx'
import { CurrentSubscriptionCard } from '../components/CurrentSubscriptionCard.tsx'
import { DowngradeModal } from '../components/DowngradeModal.tsx'
import { PlanCard } from '../components/PlanCard.tsx'
import {
  useCheckoutMutation,
  useDowngradeMutation,
  usePlansQuery,
  useSubscriptionQuery,
} from '../hooks/useBilling.ts'
import { PLAN_META } from '../services/formatters.ts'
import { loadRazorpayCheckoutScript } from '../services/razorpayLoader.ts'
import type {
  PaidPlanId,
  RazorpayPaymentFailedResponse,
} from '../types/billing.ts'

const POLL_INTERVAL_MS = 3_000
const MAX_POLL_DURATION_MS = 60_000
const MAX_COOLDOWN_SECONDS = 300

type ConfirmationState =
  | { phase: 'idle' }
  | { phase: 'confirming'; targetPlan: PaidPlanId }
  | { phase: 'confirmed'; targetPlan: PaidPlanId }
  | { phase: 'timeout'; targetPlan: PaidPlanId; reason?: 'rate_limited' }

interface BannerMessage {
  variant: 'error' | 'success' | 'info'
  message: string
}

export function BillingPage() {
  const { user } = useAuth()

  const cache = useQueryClient()
  const plansQuery = usePlansQuery()
  const subscriptionQuery = useSubscriptionQuery()
  const { refetch: refetchSubscription } = subscriptionQuery
  const checkoutMutation = useCheckoutMutation()
  const downgradeMutation = useDowngradeMutation()

  const [activeCheckoutPlan, setActiveCheckoutPlan] =
    useState<PaidPlanId | null>(null)
  const [isOpeningCheckout, setIsOpeningCheckout] = useState(false)
  const [confirmation, setConfirmation] = useState<ConfirmationState>({
    phase: 'idle',
  })
  const [banner, setBanner] = useState<BannerMessage | null>(null)
  const [rateLimitSecondsLeft, setRateLimitSecondsLeft] = useState(0)
  const [isDowngradeModalOpen, setIsDowngradeModalOpen] = useState(false)
  const [downgradeError, setDowngradeError] = useState<string | null>(null)

  const checkoutLockRef = useRef(false)
  const refreshLockRef = useRef(false)
  const pollTimerRef = useRef<number | null>(null)
  const isMountedRef = useRef(true)

  useEffect(() => {
    isMountedRef.current = true
    return () => {
      isMountedRef.current = false
      if (pollTimerRef.current !== null) {
        window.clearTimeout(pollTimerRef.current)
        pollTimerRef.current = null
      }
    }
  }, [])

  // Countdown timer when respecting a Retry-After header from HTTP 429.
  useEffect(() => {
    if (rateLimitSecondsLeft <= 0) return

    const timerId = window.setTimeout(() => {
      setRateLimitSecondsLeft((prev) => Math.max(0, prev - 1))
    }, 1000)

    return () => {
      window.clearTimeout(timerId)
    }
  }, [rateLimitSecondsLeft])

  const startRateLimitCooldown = useCallback((error: unknown) => {
    const retryAfter = getRetryAfterSeconds(error)
    if (retryAfter && retryAfter > 0) {
      setRateLimitSecondsLeft(Math.min(retryAfter, MAX_COOLDOWN_SECONDS))
    }
  }, [])

  const isCheckoutBusy =
    checkoutMutation.isPending ||
    isOpeningCheckout ||
    activeCheckoutPlan !== null

  const clearPollTimer = useCallback(() => {
    if (pollTimerRef.current !== null) {
      window.clearTimeout(pollTimerRef.current)
      pollTimerRef.current = null
    }
  }, [])

  const checkSubscriptionOnce = useCallback(
    async (
      targetPlan?: PaidPlanId,
    ): Promise<'confirmed' | 'rate_limited' | 'pending'> => {
      if (refreshLockRef.current) return 'pending'
      refreshLockRef.current = true

      try {
        const result = await refetchSubscription()

        if (result.error) {
          if (isHttpStatus(result.error, 429)) {
            if (isMountedRef.current) {
              startRateLimitCooldown(result.error)
              setBanner({
                variant: 'error',
                message: normalizeApiError(
                  result.error,
                  'Too many requests. Please wait a moment and try again.',
                ).message,
              })
            }
            return 'rate_limited'
          }
          return 'pending'
        }

        const latest = result.data
        if (
          targetPlan &&
          latest &&
          latest.plan === targetPlan &&
          latest.status.toLowerCase() === 'active'
        ) {
          if (isMountedRef.current) {
            clearPollTimer()
            void cache.invalidateQueries({ queryKey: ['workspace'] })
            notify('Plan updated')
            setConfirmation({ phase: 'confirmed', targetPlan })
            setBanner({
              variant: 'success',
              message: `Subscription confirmed! Your workspace is now on the ${PLAN_META[targetPlan].name} plan.`,
            })
          }
          return 'confirmed'
        }

        return 'pending'
      } finally {
        refreshLockRef.current = false
      }
    },
    [cache, clearPollTimer, refetchSubscription, startRateLimitCooldown],
  )

  // Start bounded polling ONLY after Razorpay Checkout reports successful payment.
  // Polls every 3 seconds for up to 60 seconds; stops immediately on confirmation,
  // timeout, unmount, or HTTP 429.
  useEffect(() => {
    if (confirmation.phase !== 'confirming') {
      clearPollTimer()
      return
    }

    const targetPlan = confirmation.targetPlan
    const startedAt = Date.now()
    let cancelled = false

    const scheduleNext = (delayMs: number) => {
      clearPollTimer()
      pollTimerRef.current = window.setTimeout(() => {
        void runPoll()
      }, delayMs)
    }

    const runPoll = async () => {
      if (cancelled) return

      const outcome = await checkSubscriptionOnce(targetPlan)
      if (cancelled || outcome === 'confirmed') return

      if (outcome === 'rate_limited') {
        clearPollTimer()
        setConfirmation({
          phase: 'timeout',
          targetPlan,
          reason: 'rate_limited',
        })
        return
      }

      const elapsed = Date.now() - startedAt
      if (elapsed >= MAX_POLL_DURATION_MS) {
        clearPollTimer()
        setConfirmation({ phase: 'timeout', targetPlan })
        return
      }

      const remaining = MAX_POLL_DURATION_MS - elapsed
      scheduleNext(Math.min(POLL_INTERVAL_MS, Math.max(250, remaining)))
    }

    scheduleNext(POLL_INTERVAL_MS)

    return () => {
      cancelled = true
      clearPollTimer()
    }
  }, [confirmation, checkSubscriptionOnce, clearPollTimer])

  const handleManualRefresh = async () => {
    if (rateLimitSecondsLeft > 0 || subscriptionQuery.isFetching) return

    const targetPlan =
      confirmation.phase === 'confirming' || confirmation.phase === 'timeout'
        ? confirmation.targetPlan
        : undefined
    await checkSubscriptionOnce(targetPlan)
  }

  const handleSelectPaidPlan = async (planId: PaidPlanId) => {
    if (checkoutLockRef.current || isCheckoutBusy || rateLimitSecondsLeft > 0) {
      return
    }

    checkoutLockRef.current = true
    clearPollTimer()
    setActiveCheckoutPlan(planId)
    setIsOpeningCheckout(true)
    setBanner(null)
    setConfirmation({ phase: 'idle' })

    try {
      const [order] = await Promise.all([
        checkoutMutation.mutateAsync({ plan: planId }),
        loadRazorpayCheckoutScript(),
      ])

      if (!isMountedRef.current) return

      const Razorpay = window.Razorpay
      if (!Razorpay) {
        throw new Error(
          'Razorpay Checkout is unavailable right now. Please refresh and try again.',
        )
      }

      let paymentFailedHandled = false

      const rzp = new Razorpay({
        key: order.keyId,
        amount: order.amount,
        currency: order.currency,
        order_id: order.orderId,
        name: 'FlowPilot',
        description: `${PLAN_META[planId].name} Plan — 30-day access (TEST MODE)`,
        prefill: {
          name: user?.name,
          email: user?.email,
        },
        theme: {
          color: '#2563eb',
        },
        handler: () => {
          // Never activate a plan from the client callback alone.
          // The polling effect owns refetching GET /subscriptions/me every 3s (max 60s).
          if (!isMountedRef.current) return
          checkoutLockRef.current = false
          setActiveCheckoutPlan(null)
          setIsOpeningCheckout(false)
          setBanner(null)
          setConfirmation({
            phase: 'confirming',
            targetPlan: planId,
          })
        },
        modal: {
          escape: true,
          ondismiss: () => {
            if (!isMountedRef.current) return
            checkoutLockRef.current = false
            setActiveCheckoutPlan(null)
            setIsOpeningCheckout(false)
            if (!paymentFailedHandled) {
              setBanner({
                variant: 'info',
                message:
                  'Checkout was closed before payment completed. No changes were made to your subscription.',
              })
            }
          },
        },
      })

      rzp.on('payment.failed', (response: RazorpayPaymentFailedResponse) => {
        paymentFailedHandled = true
        if (!isMountedRef.current) return
        checkoutLockRef.current = false
        setActiveCheckoutPlan(null)
        setIsOpeningCheckout(false)

        const safeDescription =
          typeof response?.error?.description === 'string' &&
          response.error.description.trim()
            ? response.error.description.trim()
            : 'Payment could not be completed.'

        setBanner({
          variant: 'error',
          message: `${safeDescription} No plan changes were applied. Please try again.`,
        })
      })

      rzp.open()
    } catch (error) {
      if (!isMountedRef.current) return
      if (isHttpStatus(error, 429)) {
        startRateLimitCooldown(error)
      }
      const normalized = normalizeApiError(
        error,
        'Unable to start checkout. Please try again.',
      )
      setBanner({
        variant: 'error',
        message: normalized.message,
      })
    } finally {
      if (isMountedRef.current) {
        checkoutLockRef.current = false
        setActiveCheckoutPlan(null)
        setIsOpeningCheckout(false)
      }
    }
  }

  const handleOpenDowngrade = () => {
    setDowngradeError(null)
    setIsDowngradeModalOpen(true)
  }

  const handleCloseDowngrade = () => {
    if (downgradeMutation.isPending) return
    setIsDowngradeModalOpen(false)
    setDowngradeError(null)
  }

  const handleConfirmDowngrade = () => {
    if (downgradeMutation.isPending) return
    setDowngradeError(null)
    downgradeMutation.mutate(undefined, {
      onSuccess: () => {
        notify('Free plan activated')
        cache.removeQueries({ queryKey: ['workspace'] })
        clearPollTimer()
        setIsDowngradeModalOpen(false)
        setConfirmation({ phase: 'idle' })
        setBanner({
          variant: 'success',
          message:
            'Your workspace has been downgraded to the Free plan. Paid access has ended immediately.',
        })
      },
      onError: (error) => {
        if (isHttpStatus(error, 429)) {
          startRateLimitCooldown(error)
        }
        const normalized = normalizeApiError(
          error,
          'Unable to downgrade your plan right now. Please try again.',
        )
        setDowngradeError(normalized.message)
      },
    })
  }

  const currentSubscription = subscriptionQuery.data ?? null
  const refreshDisabled =
    subscriptionQuery.isFetching || rateLimitSecondsLeft > 0

  return (
    <AppShell>
      <div className="fp-page-header">
        <div>
          <p className="fp-page-header__eyebrow">Subscription</p>
          <h1 className="fp-page-header__title">Billing &amp; Plans</h1>
          <p className="fp-page-header__subtitle">
            Manage your FlowPilot subscription, inspect plan limits, and upgrade
            or downgrade your workspace anytime.
          </p>
        </div>
      </div>

      {/* Explicit Test Mode notice */}
      <div className="fp-test-banner" role="note" aria-label="Test mode notice">
        <div className="fp-test-banner__content">
          <span className="fp-test-banner__badge">Test Mode</span>
          <p>
            All payments run in <strong>Razorpay Test Mode</strong> — no real
            money is charged. Paid plans grant <strong>30-day access</strong>{' '}
            with <strong>manual renewal</strong> (no automatic recurring
            debits).
          </p>
        </div>
      </div>

      {/* Payment verification loading state */}
      {confirmation.phase === 'confirming' && (
        <div className="fp-confirm-banner" role="status" aria-live="polite">
          <div className="fp-confirm-banner__body">
            <span className="fp-spinner" aria-hidden="true" />
            <div>
              <p className="fp-confirm-banner__title">
                Payment received. Confirming subscription…
              </p>
              <p className="fp-confirm-banner__text">
                Verifying your payment with our backend webhook for the{' '}
                {PLAN_META[confirmation.targetPlan].name} plan. Checking every 3
                seconds (up to 60 seconds).
              </p>
            </div>
          </div>
          <button
            type="button"
            className="fp-btn fp-btn--secondary fp-btn--sm"
            onClick={() => void handleManualRefresh()}
            disabled={refreshDisabled}
          >
            {subscriptionQuery.isFetching
              ? 'Checking…'
              : rateLimitSecondsLeft > 0
                ? `Wait ${rateLimitSecondsLeft}s`
                : 'Refresh Status'}
          </button>
        </div>
      )}

      {/* Timeout or rate-limited pending state */}
      {confirmation.phase === 'timeout' && (
        <div
          className="fp-confirm-banner fp-confirm-banner--timeout"
          role="alert"
          aria-live="assertive"
        >
          <div className="fp-confirm-banner__body">
            <div>
              <p className="fp-confirm-banner__title">
                Payment verification pending
              </p>
              <p className="fp-confirm-banner__text">
                {confirmation.reason === 'rate_limited'
                  ? 'Automatic checks paused because the server asked us to slow down. Please wait a moment and click Refresh Status.'
                  : `Your ${PLAN_META[confirmation.targetPlan].name} plan has not been confirmed by the backend webhook yet. Please click Refresh Status to check again.`}
              </p>
            </div>
          </div>
          <button
            type="button"
            className="fp-btn fp-btn--secondary fp-btn--sm"
            onClick={() => void handleManualRefresh()}
            disabled={refreshDisabled}
          >
            {subscriptionQuery.isFetching ? (
              <>
                <span className="fp-spinner" aria-hidden="true" />
                Refreshing…
              </>
            ) : rateLimitSecondsLeft > 0 ? (
              `Wait ${rateLimitSecondsLeft}s`
            ) : (
              'Refresh Status'
            )}
          </button>
        </div>
      )}

      {banner && (
        <FormAlert variant={banner.variant} message={banner.message} />
      )}

      {/* Current subscription section */}
      {subscriptionQuery.isPending ? (
        <SubscriptionSkeleton />
      ) : subscriptionQuery.isError ? (
        <div className="fp-billing-state" role="alert">
          <h2 className="fp-billing-state__title">
            Unable to load your subscription
          </h2>
          <p className="fp-billing-state__text">
            {normalizeApiError(subscriptionQuery.error).message}
          </p>
          <button
            type="button"
            className="fp-btn fp-btn--secondary fp-btn--sm"
            onClick={() => void handleManualRefresh()}
            disabled={refreshDisabled}
          >
            {rateLimitSecondsLeft > 0
              ? `Retry in ${rateLimitSecondsLeft}s`
              : 'Retry'}
          </button>
        </div>
      ) : currentSubscription ? (
        <CurrentSubscriptionCard
          subscription={currentSubscription}
          isRefreshing={refreshDisabled}
          isDowngrading={downgradeMutation.isPending}
          isCheckoutBusy={isCheckoutBusy}
          onRefresh={() => void handleManualRefresh()}
          onRequestDowngrade={handleOpenDowngrade}
        />
      ) : (
        <div className="fp-billing-state">
          <h2 className="fp-billing-state__title">
            No subscription data available
          </h2>
          <p className="fp-billing-state__text">
            Refresh to check your current workspace plan.
          </p>
          <button
            type="button"
            className="fp-btn fp-btn--secondary fp-btn--sm"
            onClick={() => void handleManualRefresh()}
            disabled={refreshDisabled}
          >
            Refresh Status
          </button>
        </div>
      )}

      {/* Plans section */}
      <section
        className="fp-billing-section"
        aria-labelledby="available-plans-heading"
      >
        <div className="fp-billing-section__header">
          <div>
            <h2
              id="available-plans-heading"
              className="fp-billing-section__title"
            >
              Available Plans
            </h2>
            <p className="fp-billing-section__subtitle">
              All prices are shown in INR (₹). Paid upgrades use Razorpay Test
              Mode checkout.
            </p>
          </div>
          <span className="fp-badge fp-badge--warning">Test Mode</span>
        </div>

        {plansQuery.isPending ? (
          <PlansGridSkeleton />
        ) : plansQuery.isError ? (
          <div className="fp-billing-state" role="alert">
            <h3 className="fp-billing-state__title">
              Unable to load pricing plans
            </h3>
            <p className="fp-billing-state__text">
              {normalizeApiError(plansQuery.error).message}
            </p>
            <button
              type="button"
              className="fp-btn fp-btn--secondary fp-btn--sm"
              onClick={() => void plansQuery.refetch()}
              disabled={plansQuery.isFetching}
            >
              Retry
            </button>
          </div>
        ) : !plansQuery.data || plansQuery.data.length === 0 ? (
          <div className="fp-billing-state">
            <h3 className="fp-billing-state__title">No plans configured</h3>
            <p className="fp-billing-state__text">
              Subscription plans are not available right now. Please check back
              shortly.
            </p>
          </div>
        ) : (
          <div className="fp-plans-grid">
            {plansQuery.data.map((plan) => (
              <PlanCard
                key={plan.id}
                plan={plan}
                currentPlan={currentSubscription?.plan ?? null}
                activeCheckoutPlan={activeCheckoutPlan}
                isCheckoutBusy={isCheckoutBusy || rateLimitSecondsLeft > 0}
                isDowngrading={downgradeMutation.isPending}
                onSelectPaidPlan={(planId) => void handleSelectPaidPlan(planId)}
                onRequestDowngrade={handleOpenDowngrade}
              />
            ))}
          </div>
        )}
      </section>

      {currentSubscription && (
        <DowngradeModal
          open={isDowngradeModalOpen}
          currentPlan={currentSubscription.plan}
          currentPeriodEnd={currentSubscription.currentPeriodEnd}
          isPending={downgradeMutation.isPending}
          errorMessage={downgradeError}
          onCancel={handleCloseDowngrade}
          onConfirm={handleConfirmDowngrade}
        />
      )}
    </AppShell>
  )
}
