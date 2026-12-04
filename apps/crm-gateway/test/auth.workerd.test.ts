import { env, exports } from 'cloudflare:workers'
import { expect, it } from 'vitest'
import { deactivateUser, inviteUser } from '../src/auth/invitations'

const origin = 'http://example.com'
const bindings = env as typeof env & {
  IDENTITY_DB: D1Database
  BETTER_AUTH_SECRET: string
  BETTER_AUTH_URL: string
}

function authEnv() {
  return {
    IDENTITY_DB: bindings.IDENTITY_DB,
    BETTER_AUTH_SECRET: bindings.BETTER_AUTH_SECRET,
    BETTER_AUTH_URL: bindings.BETTER_AUTH_URL,
  }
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

async function signIn(email: string, password: string) {
  const response = await send('/api/auth/sign-in/email', 'POST', { email, password })
  const cookie = (response.headers.get('set-cookie') ?? '').split(';')[0]
  return { response, cookie }
}

async function sessionRole(cookie: string) {
  const response = await send('/api/auth/get-session', 'GET', undefined, cookie)
  const body = await response.json() as { user?: { role?: string } } | null
  return body?.user?.role
}

it('rejects self-registration and the admin auth plugin', async () => {
  const signup = await send('/api/auth/sign-up/email', 'POST', {
    name: 'Open User',
    email: 'open@example.test',
    password: 'open-password',
  })
  expect(signup.status).toBe(403)
  expect(await signup.json()).toMatchObject({ code: 'FORBIDDEN' })
  const admin = await send('/api/auth/admin/create-user', 'POST', {
    name: 'Plugin User',
    email: 'plugin@example.test',
    password: 'plugin-password',
  })
  expect(admin.status).toBe(403)
  const stored = await bindings.IDENTITY_DB.prepare('SELECT COUNT(*) AS count FROM "user"').first<{ count: number }>()
  expect(stored?.count).toBe(0)
})

it('signs in, signs out, expires, revokes, and deactivates an invited account', async () => {
  const password = 'invited-password'
  const created = await inviteUser(authEnv(), {
    name: 'Invited User',
    email: 'invited@example.test',
    password,
  })
  const userId = created.user.id

  const signedIn = await signIn('invited@example.test', password)
  expect(signedIn.response.status).toBe(200)
  expect(await sessionRole(signedIn.cookie)).toBeTruthy()

  const signedOut = await send('/api/auth/sign-out', 'POST', {}, signedIn.cookie)
  expect(signedOut.status).toBe(200)
  expect(await sessionRole(signedIn.cookie)).toBeUndefined()

  const renewed = await signIn('invited@example.test', password)
  expect(renewed.response.status).toBe(200)
  await bindings.IDENTITY_DB.prepare('UPDATE "session" SET expires_at = 0 WHERE user_id = ?').bind(userId).run()
  expect(await sessionRole(renewed.cookie)).toBeUndefined()

  const restored = await signIn('invited@example.test', password)
  expect(restored.response.status).toBe(200)
  await bindings.IDENTITY_DB.prepare('DELETE FROM "session" WHERE user_id = ?').bind(userId).run()
  expect(await sessionRole(restored.cookie)).toBeUndefined()

  await deactivateUser(authEnv(), userId)
  const blocked = await signIn('invited@example.test', password)
  expect(blocked.response.status).not.toBe(200)
  expect(await sessionRole(blocked.cookie)).toBeUndefined()
  const row = await bindings.IDENTITY_DB.prepare('SELECT banned FROM "user" WHERE id = ?').bind(userId).first<{ banned: number }>()
  expect(row?.banned).toBe(1)
})
