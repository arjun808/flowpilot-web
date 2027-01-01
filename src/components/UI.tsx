import { useEffect, useState, useRef, type ReactNode } from 'react'
import { X, CheckCircle2 } from 'lucide-react'
import { getApiErrorMessage } from '../api/errors'
export function Toasts() {
  const [message, set] = useState('')
  useEffect(() => {
    let timer: number
    function show(e: Event) {
      set((e as CustomEvent<string>).detail)
      clearTimeout(timer)
      timer = window.setTimeout(() => set(''), 4000)
    }
    window.addEventListener('fp-toast', show)
    return () => {
      clearTimeout(timer)
      window.removeEventListener('fp-toast', show)
    }
  }, [])
  return (
    <div role="status">
      {message && (
        <div className="notice">
          <CheckCircle2 size={18} />
          {message}
        </div>
      )}
    </div>
  )
}
export function Dialog({
  title,
  close,
  children,
  locked,
}: {
  title: string
  close: () => void
  children: ReactNode
  locked: boolean
}) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const d = ref.current
    d?.showModal()
    return () => d?.close()
  }, [])
  return (
    <dialog
      ref={ref}
      aria-labelledby="dialog-title"
      onCancel={(e) => {
        e.preventDefault()
        if (!locked) close()
      }}
    >
      <div className="line">
        <h2 id="dialog-title">{title}</h2>
        <button
          className="icon"
          aria-label="Close"
          disabled={locked}
          onClick={close}
        >
          <X size={18} />
        </button>
      </div>
      {children}
    </dialog>
  )
}
export function Title({
  name,
  hint,
  children,
}: {
  name: string
  hint: string
  children?: ReactNode
}) {
  return (
    <header className="fp-page-header">
      <div>
        <h1 className="fp-page-header__title">{name}</h1>
        <p className="fp-page-header__subtitle">{hint}</p>
      </div>
      {children}
    </header>
  )
}
export function Badge({ value }: { value: string }) {
  return <span className={'pill ' + value}>{value}</span>
}
export function Card({ children }: { children: ReactNode }) {
  return <section className="panel">{children}</section>
}
export function Score({ value }: { value?: number | null }) {
  return (
    <div
      className="score"
      role="img"
      aria-label={value == null ? 'No score' : value + ' out of 100'}
      style={{
        background:
          'conic-gradient(var(--fp-primary) ' + (value ?? 0) + '%,#e7edf6 0)',
      }}
    >
      <b>{value ?? '—'}</b>
    </div>
  )
}
export function Table({
  columns,
  children,
}: {
  columns: string[]
  children: ReactNode
}) {
  return (
    <div className="scroll" tabIndex={0}>
      <table>
        <thead>
          <tr>
            {columns.map((c) => (
              <th key={c}>{c}</th>
            ))}
          </tr>
        </thead>
        <tbody>{children}</tbody>
      </table>
    </div>
  )
}
export function Pager({
  page,
  total,
  set,
}: {
  page: number
  total: number
  set: (n: number) => void
}) {
  return total > 1 ? (
    <div className="line pager">
      <button
        className="small"
        disabled={page <= 1}
        onClick={() => set(page - 1)}
      >
        Previous
      </button>
      Page {page} of {total}
      <button
        className="small"
        disabled={page >= total}
        onClick={() => set(page + 1)}
      >
        Next
      </button>
    </div>
  ) : null
}
export function State({
  query,
}: {
  query: { error: unknown; isPending: boolean; refetch: () => unknown }
}) {
  return query.error ? (
    <div className="error" role="alert">
      {getApiErrorMessage(query.error)}{' '}
      <button className="small" onClick={() => query.refetch()}>
        Try again
      </button>
    </div>
  ) : query.isPending ? (
    <div className="skeleton" role="status" aria-label="Loading" />
  ) : null
}
