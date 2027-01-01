import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'
import { Link, useNavigate } from 'react-router-dom'
import { normalizeApiError } from '../../../api/errors.ts'
import { AuthLayout } from '../components/AuthLayout.tsx'
import { FormAlert } from '../components/FormAlert.tsx'
import { FormField } from '../components/FormField.tsx'
import { PasswordField } from '../components/PasswordField.tsx'
import { useRegisterMutation } from '../hooks/useAuthMutations.ts'
import {
  registerSchema,
  type RegisterFormValues,
} from '../schemas/authSchemas.ts'

export function RegisterPage() {
  const navigate = useNavigate()
  const registerMutation = useRegisterMutation()

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<RegisterFormValues>({
    resolver: zodResolver(registerSchema),
    mode: 'onTouched',
    defaultValues: {
      name: '',
      email: '',
      password: '',
      confirmPassword: '',
    },
  })

  const isPending = registerMutation.isPending || isSubmitting
  const apiError = registerMutation.error
    ? normalizeApiError(
        registerMutation.error,
        'Unable to create your account. Please try again.',
      )
    : null

  const onSubmit = handleSubmit((values) => {
    registerMutation.reset()
    const email = values.email.trim()

    registerMutation.mutate(
      {
        name: values.name.trim(),
        email,
        password: values.password,
      },
      {
        onSuccess: () => {
          navigate('/login', {
            replace: true,
            state: {
              notice: 'Account created successfully. Please sign in to continue.',
              email,
            },
          })
        },
        onError: (error) => {
          const normalized = normalizeApiError(error)
          if (normalized.fieldErrors?.name) {
            setError('name', { message: normalized.fieldErrors.name })
          }
          if (normalized.fieldErrors?.email) {
            setError('email', { message: normalized.fieldErrors.email })
          }
          if (normalized.fieldErrors?.password) {
            setError('password', { message: normalized.fieldErrors.password })
          }
        },
      },
    )
  })

  return (
    <AuthLayout
      title="Create your account"
      subtitle="Get started with FlowPilot in less than a minute."
      footer={
        <>
          Already have an account? <Link to="/login">Sign in</Link>
        </>
      }
    >
      {apiError && <FormAlert variant="error" message={apiError.message} />}

      <form className="fp-auth__form" onSubmit={onSubmit} noValidate>
        <FormField
          id="register-name"
          label="Full name"
          type="text"
          autoComplete="name"
          placeholder="Jordan Patel"
          disabled={isPending}
          error={errors.name?.message}
          {...register('name')}
        />

        <FormField
          id="register-email"
          label="Work email"
          type="email"
          autoComplete="email"
          placeholder="you@company.com"
          disabled={isPending}
          error={errors.email?.message}
          {...register('email')}
        />

        <PasswordField
          id="register-password"
          label="Password"
          autoComplete="new-password"
          placeholder="Create a strong password"
          hint="At least 8 characters with uppercase, lowercase, and a number."
          disabled={isPending}
          error={errors.password?.message}
          {...register('password')}
        />

        <PasswordField
          id="register-confirm-password"
          label="Confirm password"
          autoComplete="new-password"
          placeholder="Re-enter your password"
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
              Creating account…
            </>
          ) : (
            'Create account'
          )}
        </button>
      </form>
    </AuthLayout>
  )
}
