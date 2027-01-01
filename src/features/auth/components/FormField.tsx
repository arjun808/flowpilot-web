import type { InputHTMLAttributes, ReactNode, Ref } from 'react'

interface FormFieldProps extends InputHTMLAttributes<HTMLInputElement> {
  id: string
  label: string
  error?: string
  hint?: string
  labelRight?: ReactNode
  ref?: Ref<HTMLInputElement>
}

export function FormField({
  id,
  label,
  error,
  hint,
  labelRight,
  className = '',
  ref,
  ...rest
}: FormFieldProps) {
  const errorId = `${id}-error`
  const hintId = `${id}-hint`
  const describedBy =
    [error ? errorId : null, hint ? hintId : null].filter(Boolean).join(' ') ||
    undefined

  return (
    <div className="fp-field">
      <div className="fp-field__label-row">
        <label htmlFor={id} className="fp-field__label">
          {label}
        </label>
        {labelRight}
      </div>

      <input
        ref={ref}
        id={id}
        className={`fp-input${error ? ' fp-input--error' : ''}${className ? ` ${className}` : ''}`}
        aria-invalid={error ? 'true' : undefined}
        aria-describedby={describedBy}
        {...rest}
      />

      {hint && !error && (
        <span id={hintId} className="fp-field__hint">
          {hint}
        </span>
      )}

      {error && (
        <span id={errorId} className="fp-field__error" role="alert">
          {error}
        </span>
      )}
    </div>
  )
}
