const DISALLOWED_REDIRECT_PREFIXES = [
  '/login',
  '/register',
  '/forgot-password',
  '/reset-password',
]

export function getSafeRedirectPath(
  candidate: unknown,
  fallback = '/dashboard',
): string {
  if (typeof candidate !== 'string') return fallback

  const trimmed = candidate.trim()
  if (!trimmed.startsWith('/') || trimmed.startsWith('//')) return fallback
  if (trimmed.includes('\\')) return fallback

  const pathname = trimmed.split('?')[0]?.split('#')[0] ?? ''
  if (
    DISALLOWED_REDIRECT_PREFIXES.some(
      (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`),
    )
  ) {
    return fallback
  }

  return trimmed
}

export function buildLocationFromPath(location: {
  pathname: string
  search?: string
  hash?: string
}): string {
  return `${location.pathname}${location.search ?? ''}${location.hash ?? ''}`
}
