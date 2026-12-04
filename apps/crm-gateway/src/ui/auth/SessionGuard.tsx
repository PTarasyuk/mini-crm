import { useEffect, useState } from 'react'
import type { ReactNode } from 'react'
import { clearPrivateSessionCache } from '../query/client'
import { SignInScreen } from './SignInScreen'
import { loadSession, safeReturnPath, signOut } from './session-api'
import type { SessionUser } from './session-api'

export function SessionGuard({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<SessionUser | null | undefined>(undefined)
  const [notice, setNotice] = useState<401 | 403 | null>(null)

  useEffect(() => {
    let active = true
    loadSession()
      .then(async next => {
        await clearPrivateSessionCache()
        if (!active) return
        setUser(next)
        setNotice(next ? null : 401)
      })
      .catch(() => {
        if (!active) return
        setUser(null)
        setNotice(401)
      })
    return () => {
      active = false
    }
  }, [])

  async function signedIn() {
    await clearPrivateSessionCache()
    const next = await loadSession()
    setUser(next)
    setNotice(next ? null : 401)
    const current = window.location.pathname + window.location.search
    const requested = new URLSearchParams(window.location.search).get('next')
    const target = safeReturnPath(requested, current)
    if (target !== current) window.location.assign(target)
  }

  async function leave() {
    await signOut()
    await clearPrivateSessionCache()
    setUser(null)
    setNotice(401)
  }

  if (user === undefined) return <p>Checking session</p>
  if (!user) return <SignInScreen notice={notice} onSignedIn={() => void signedIn()} />

  return (
    <>
      <p>Signed in as {user.email} ({user.role}) <button type="button" onClick={() => void leave()}>Sign out</button></p>
      {children}
    </>
  )
}
