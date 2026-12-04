import { useState } from 'react'
import type { FormEvent } from 'react'
import { SessionError, signIn } from './session-api'

export function AccessNotice({ status }: { status: 401 | 403 }) {
  if (status === 401) return <p role="alert">Sign in is required.</p>
  return <p role="alert">You do not have permission for this action.</p>
}

export function SignInScreen({
  notice,
  onSignedIn,
}: {
  notice: 401 | 403 | null
  onSignedIn: () => void
}) {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [access, setAccess] = useState<401 | 403 | null>(notice)
  const [pending, setPending] = useState(false)

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setPending(true)
    setAccess(null)
    try {
      await signIn(email, password)
      onSignedIn()
    } catch (error) {
      if (error instanceof SessionError && (error.status === 401 || error.status === 403)) {
        setAccess(error.status)
      } else setAccess(401)
    } finally {
      setPending(false)
    }
  }

  const shown = access ?? notice

  return (
    <section aria-labelledby="sign-in-heading">
      <h1 id="sign-in-heading">Sign in</h1>
      {shown && <AccessNotice status={shown} />}
      <form onSubmit={event => void submit(event)}>
        <label htmlFor="sign-in-email">Email</label>
        <input id="sign-in-email" type="email" autoComplete="username" required
          value={email} onChange={event => setEmail(event.target.value)} />
        <label htmlFor="sign-in-password">Password</label>
        <input id="sign-in-password" type="password" autoComplete="current-password" required
          value={password} onChange={event => setPassword(event.target.value)} />
        <button type="submit" disabled={pending}>Sign in</button>
      </form>
    </section>
  )
}
