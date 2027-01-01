import { zodResolver } from '@hookform/resolvers/zod'
import { useMemo } from 'react'
import { useForm } from 'react-hook-form'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { normalizeApiError } from '../../../api/errors.ts'
import { AuthLayout } from '../components/AuthLayout.tsx'
import { FormAlert } from '../components/FormAlert.tsx'
import { PasswordField } from '../components/PasswordField.tsx'
import { useResetPasswordMutation } from '../hooks/useAuthMutations.ts'
import {
  resetPasswordSchema,
  resetTokenSchema,
  type ResetPasswordFormValues,
} from '../schemas/authSchemas.ts'

export function ResetPasswordPage() {
  const [searchParams] = useSearchParams()
  const navigate = useNavigate()
  const resetPasswordMutation = useResetPasswordMutation()

  // Extract and validate reset token without ever logging it.
  const tokenValidation = useMemo(
    () => resetTokenSchema.safeParse(searchParams.get('token') ?? ''),
    [searchParams],
  )

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<ResetPasswordFormValues>({
    resolver: zodResolver(resetPasswordSchema),
    mode: 'onTouched',
    defaultValues: {
      newPassword: '',
      confirmPassword: '',
    },
  })

  const isPending = resetPasswordMutation.isPending || isSubmitting
  const apiError = resetPasswordMutation.error
    ? normalizeApiError(
        resetPasswordMutation.error,
        'Unable to reset your password. The link may have expired.',
      )
    : null

  const onSubmit = handleSubmit((values) => {
    if (!tokenValidation.success) return

    resetPasswordMutation.reset()
    resetPasswordMutation.mutate(
      {
        token: tokenValidation.data,
        newPassword: values.newPassword,
      },
      {
        onSuccess: () => {
          navigate('/login', {
            replace: true,
            state: {
              notice:
                'Your password has been updated. Please sign in with your new password.',
            },
          })
        },
        onError: (error) => {
          const normalized = normalizeApiError(error)
          if (normalized.fieldErrors?.newPassword) {
            setError('newPassword', {
              message: normalized.fieldErrors.newPassword,
            })
          }
        },
      },
    )
  })

  if (!tokenValidation.success) {
    return (
      <AuthLayout
        title="Invalid reset link"
        subtitle="We could not verify a password reset token in this URL."
        footer={
          <>
            Remembered your password? <Link to="/login">Back to sign in</Link>
          </>
        }
      >
        <FormAlert
          variant="error"
          message="This password reset link is missing or malformed. Please request a new reset link to continue."
        />
        <Link
          to="/forgot-password"
          className="fp-btn fp-btn--primary fp-btn--block"
        >
          Request a new reset link
        </Link>
      </AuthLayout>
    )
  }

  return (
    <AuthLayout
      title="Set a new password"
      subtitle="Choose a strong password to protect your FlowPilot account."
      footer={
        <>
          Back to <Link to="/login">Sign in</Link>
        </>
      }
    >
      {apiError && <FormAlert variant="error" message={apiError.message} />}

      <form className="fp-auth__form" onSubmit={onSubmit} noValidate>
        <PasswordField
          id="reset-new-password"
          label="New password"
          autoComplete="new-password"
          placeholder="Create a strong password"
          hint="At least 8 characters with uppercase, lowercase, and a number."
          disabled={isPending}
          error={errors.newPassword?.message}
          {...register('newPassword')}
        />

        <PasswordField
          id="reset-confirm-password"
          label="Confirm new password"
          autoComplete="new-password"
          placeholder="Re-enter your new password"
          disabled={isPending}
          error={errors.confirmPassword?.message}
          {...register('confirmPassword')}
        />

        <button
          type="submit"
          className="fp-btn fp-btn--primary fp-btn--block"
          disabled={isPending}
        >
          {isPending ? (
            <>
              <span className="fp-spinner" aria-hidden="true" />
              Updating password…
            </>
          ) : (
            'Reset password'
          )}
        </button>
      </form>
    </AuthLayout>
  )
}
