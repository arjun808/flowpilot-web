import { useEffect, useRef, useState } from 'react'
import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import {
  getRetryAfterSeconds,
  isHttpStatus,
  normalizeApiError,
} from '../../../api/errors.ts'
import { AuthLayout } from '../components/AuthLayout.tsx'
import { FormAlert } from '../components/FormAlert.tsx'
import { FormField } from '../components/FormField.tsx'
import { PasswordField } from '../components/PasswordField.tsx'
import { useLoginMutation } from '../hooks/useAuthMutations.ts'
import { loginSchema, type LoginFormValues } from '../schemas/authSchemas.ts'
import { getSafeRedirectPath } from '../services/redirect.ts'

interface LoginLocationState {
  from?: unknown
  notice?: string
  email?: string
}

const MAX_LOGIN_COOLDOWN_SECONDS = 300

export function LoginPage() {
  const navigate = useNavigate()
  const location = useLocation()
  const locationState = location.state as LoginLocationState | null
  const loginMutation = useLoginMutation()
  const loginLockRef = useRef(false)
  const [rateLimitSecondsLeft, setRateLimitSecondsLeft] = useState(0)

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    mode: 'onTouched',
    defaultValues: {
      email:
        typeof locationState?.email === 'string' ? locationState.email : '',
      password: '',
    },
  })

  useEffect(() => {
    if (rateLimitSecondsLeft <= 0) return

    const timerId = window.setTimeout(() => {
      setRateLimitSecondsLeft((prev) => Math.max(0, prev - 1))
    }, 1000)

    return () => {
      window.clearTimeout(timerId)
    }
  }, [rateLimitSecondsLeft])

  const isPending = loginMutation.isPending || isSubmitting
  const isRateLimited = rateLimitSecondsLeft > 0
  const apiError = loginMutation.error
    ? normalizeApiError(
        loginMutation.error,
        'Unable to sign in. Please verify your credentials and try again.',
      )
    : null

  const alertMessage =
    apiError?.status === 429 && isRateLimited
      ? `Too many login attempts. Please wait ${rateLimitSecondsLeft} ${rateLimitSecondsLeft === 1 ? 'second' : 'seconds'} and try again.`
      : apiError?.message

  const onSubmit = (values: LoginFormValues) => {
    if (loginLockRef.current || isPending || isRateLimited) return
    loginLockRef.current = true
    loginMutation.reset()

    loginMutation.mutate(
      {
        email: values.email.trim(),
        password: values.password,
      },
      {
        onSuccess: () => {
          const destination = getSafeRedirectPath(
            locationState?.from,
            '/dashboard',
          )
          navigate(destination, { replace: true })
        },
        onError: (error) => {
          if (isHttpStatus(error, 429)) {
            const retryAfter = getRetryAfterSeconds(error)
            if (retryAfter && retryAfter > 0) {
              setRateLimitSecondsLeft(
                Math.min(retryAfter, MAX_LOGIN_COOLDOWN_SECONDS),
              )
            }
            return
          }

          const normalized = normalizeApiError(error)
          if (normalized.fieldErrors?.email) {
            setError('email', { message: normalized.fieldErrors.email })
          }
          if (normalized.fieldErrors?.password) {
            setError('password', { message: normalized.fieldErrors.password })
          }
        },
        onSettled: () => {
          loginLockRef.current = false
        },
      },
    )
  }

  return (
    <AuthLayout
      title="Welcome back"
      subtitle="Sign in to your FlowPilot account to manage your workspace."
      footer={
        <>
          Don&apos;t have an account?{' '}
          <Link to="/register">Create an account</Link>
        </>
      }
    >
      {locationState?.notice && !alertMessage && (
        <FormAlert variant="success" message={locationState.notice} />
      )}

      {alertMessage && <FormAlert variant="error" message={alertMessage} />}

      <form
        className="fp-auth__form"
        onSubmit={(event) => void handleSubmit(onSubmit)(event)}
        noValidate
      >
        <FormField
          id="login-email"
          label="Email address"
          type="email"
          autoComplete="email"
          placeholder="you@company.com"
          disabled={isPending}
          error={errors.email?.message}
          {...register('email')}
        />

        <PasswordField
          id="login-password"
          label="Password"
          autoComplete="current-password"
          placeholder="Enter your password"
          disabled={isPending}
          error={errors.password?.message}
          labelRight={
            <Link to="/forgot-password" className="fp-auth__helper-link">
              Forgot password?
            </Link>
          }
          {...register('password')}
        />

        <button
          type="submit"
          className="fp-btn fp-btn--primary fp-btn--block"
          disabled={isPending || isRateLimited}
        >
          {isPending ? (
            <>
              <span className="fp-spinner" aria-hidden="true" />
              Signing in…
            </>
          ) : isRateLimited ? (
            `Try again in ${rateLimitSecondsLeft}s`
          ) : (
            'Sign in'
          )}
        </button>
      </form>
    </AuthLayout>
  )
}
