import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'
import { Link } from 'react-router-dom'
import { normalizeApiError } from '../../../api/errors.ts'
import { AuthLayout } from '../components/AuthLayout.tsx'
import { FormAlert } from '../components/FormAlert.tsx'
import { FormField } from '../components/FormField.tsx'
import { useForgotPasswordMutation } from '../hooks/useAuthMutations.ts'
import {
  forgotPasswordSchema,
  type ForgotPasswordFormValues,
} from '../schemas/authSchemas.ts'

const GENERIC_SUCCESS_MESSAGE =
  "If an account exists for that email address, we've sent password reset instructions. Please check your inbox and spam folder."

export function ForgotPasswordPage() {
  const forgotPasswordMutation = useForgotPasswordMutation()

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<ForgotPasswordFormValues>({
    resolver: zodResolver(forgotPasswordSchema),
    mode: 'onTouched',
    defaultValues: {
      email: '',
    },
  })

  const isPending = forgotPasswordMutation.isPending || isSubmitting
  const apiError = forgotPasswordMutation.error
    ? normalizeApiError(
        forgotPasswordMutation.error,
        'Unable to process your request right now. Please try again.',
      )
    : null

  const onSubmit = handleSubmit((values) => {
    forgotPasswordMutation.mutate(
      { email: values.email.trim() },
      {
        onError: (error) => {
          const normalized = normalizeApiError(error)
          if (normalized.fieldErrors?.email) {
            setError('email', { message: normalized.fieldErrors.email })
          }
        },
      },
    )
  })

  return (
    <AuthLayout
      title="Reset your password"
      subtitle="Enter your email address and we will send you a link to set a new password."
      footer={
        <>
          Remembered your password? <Link to="/login">Back to sign in</Link>
        </>
      }
    >
      {forgotPasswordMutation.isSuccess ? (
        <>
          <FormAlert variant="success" message={GENERIC_SUCCESS_MESSAGE} />
          <Link to="/login" className="fp-btn fp-btn--primary fp-btn--block">
            Return to sign in
          </Link>
        </>
      ) : (
        <>
          {apiError && <FormAlert variant="error" message={apiError.message} />}

          <form className="fp-auth__form" onSubmit={onSubmit} noValidate>
            <FormField
              id="forgot-email"
              label="Email address"
              type="email"
              autoComplete="email"
              placeholder="you@company.com"
              disabled={isPending}
              error={errors.email?.message}
              {...register('email')}
            />

            <button
              type="submit"
              className="fp-btn fp-btn--primary fp-btn--block"
              disabled={isPending}
            >
              {isPending ? (
                <>
                  <span className="fp-spinner" aria-hidden="true" />
                  Sending instructions…
                </>
              ) : (
                'Send reset link'
              )}
            </button>
          </form>
        </>
      )}
    </AuthLayout>
  )
}
