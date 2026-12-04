import { env, exports } from 'cloudflare:workers'
import { expect, it } from 'vitest'
import { inviteUser } from '../src/auth/invitations'
import { clearPrivateSessionCache, queryClient } from '../src/ui/query/client'
import { safeReturnPath } from '../src/ui/auth/session-api'

const origin = 'http://example.com'
const bindings = env as typeof env & {
  IDENTITY_DB: D1Database
  BETTER_AUTH_SECRET: string
  BETTER_AUTH_URL: string
}

function send(path: string, method: string, body?: unknown, cookie?: string) {
  return exports.default.fetch(origin + path, {
    method,
    headers: {
      'content-type': 'application/json',
      origin,
      ...(cookie ? { cookie } : {}),
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  })
}

it('clears private query data and accepts only a same-origin return path', async () => {
  queryClient.setQueryData(['directory', 'companies'], [{ id: 'previous-user' }])
  queryClient.setQueryData(['deals', 'all', 'updated', 1], [{ id: 'previous-deal' }])
  queryClient.setQueryData(['activities', 'company-1'], [{ id: 'previous-activity' }])
  queryClient.setQueryData(['health'], { ok: true })
  await clearPrivateSessionCache()
  expect(queryClient.getQueryData(['directory', 'companies'])).toBeUndefined()
  expect(queryClient.getQueryData(['deals', 'all', 'updated', 1])).toBeUndefined()
  expect(queryClient.getQueryData(['activities', 'company-1'])).toBeUndefined()
  expect(queryClient.getQueryData(['health'])).toEqual({ ok: true })
  expect(safeReturnPath('/deals?order=updated&page=1')).toBe('/deals?order=updated&page=1')
  expect(safeReturnPath('https://evil.example/steal')).toBe('/')
  expect(safeReturnPath('//evil.example/phish')).toBe('/')
})

it('signs out one user before another session starts', async () => {
  const password = 'session-ui-password'
  const first = await inviteUser({
    IDENTITY_DB: bindings.IDENTITY_DB,
    BETTER_AUTH_SECRET: bindings.BETTER_AUTH_SECRET,
    BETTER_AUTH_URL: bindings.BETTER_AUTH_URL,
  }, { name: 'First Session', email: 'first-session@example.test', password })
  await bindings.IDENTITY_DB.prepare('UPDATE "user" SET role = ? WHERE id = ?').bind('viewer', first.user.id).run()
  const signedIn = await send('/api/auth/sign-in/email', 'POST', {
    email: 'first-session@example.test',
    password,
  })
  expect(signedIn.status).toBe(200)
  const cookie = (signedIn.headers.get('set-cookie') ?? '').split(';')[0]
  queryClient.setQueryData(['directory', 'companies'], [{ id: first.user.id }])

  const signedOut = await send('/api/auth/sign-out', 'POST', {}, cookie)
  expect(signedOut.status).toBe(200)
  await clearPrivateSessionCache()
  expect(queryClient.getQueryData(['directory', 'companies'])).toBeUndefined()
  const session = await send('/api/auth/get-session', 'GET', undefined, cookie)
  const body = await session.json() as { user?: { id?: string } } | null
  expect(body?.user?.id).toBeUndefined()

  const second = await inviteUser({
    IDENTITY_DB: bindings.IDENTITY_DB,
    BETTER_AUTH_SECRET: bindings.BETTER_AUTH_SECRET,
    BETTER_AUTH_URL: bindings.BETTER_AUTH_URL,
  }, { name: 'Second Session', email: 'second-session@example.test', password })
  expect(second.user.id).not.toBe(first.user.id)
  queryClient.setQueryData(['directory', 'companies'], [{ id: second.user.id }])
  expect(queryClient.getQueryData(['directory', 'companies'])).toEqual([{ id: second.user.id }])
})
