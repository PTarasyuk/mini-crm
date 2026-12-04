export type SessionUser = {
  id: string
  email: string
  name: string
  role: string
}

export class SessionError extends Error {
  constructor(readonly status: number) {
    super('Session request failed')
  }
}

export function safeReturnPath(value: string | null | undefined, fallback = '/') {
  if (!value || !value.startsWith('/') || value.startsWith('//') || value.includes('\\')) {
    return fallback
  }
  if (value.includes('://')) return fallback
  return value
}

export async function loadSession() {
  const response = await fetch('/api/auth/get-session', { credentials: 'same-origin' })
  if (response.status === 401) return null
  if (!response.ok) throw new SessionError(response.status)
  const body = await response.json() as { user?: SessionUser } | null
  if (!body?.user?.id) return null
  return body.user
}

export async function signIn(email: string, password: string) {
  const response = await fetch('/api/auth/sign-in/email', {
    method: 'POST',
    credentials: 'same-origin',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ email, password }),
  })
  if (!response.ok) throw new SessionError(response.status)
}

export async function signOut() {
  const response = await fetch('/api/auth/sign-out', {
    method: 'POST',
    credentials: 'same-origin',
    headers: { 'content-type': 'application/json' },
    body: '{}',
  })
  if (!response.ok) throw new SessionError(response.status)
}
