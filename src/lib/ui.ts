export function notify(message: string) {
  window.dispatchEvent(new CustomEvent('fp-toast', { detail: message }))
}
export function date(value?: string | null) {
  return value && Number.isFinite(Date.parse(value))
    ? new Date(value).toLocaleString(undefined, {
        dateStyle: 'medium',
        timeStyle: 'short',
      })
    : '—'
}
