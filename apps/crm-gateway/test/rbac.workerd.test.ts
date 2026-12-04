import { env, exports } from 'cloudflare:workers'
import { expect, it } from 'vitest'
import { authorizeCommand } from '../src/auth/authorize'
import { inviteUser } from '../src/auth/invitations'

const origin = 'http://example.com'
const bindings = env as typeof env & {
  IDENTITY_DB: D1Database
  DIRECTORY_DB: D1Database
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
  expect(response.status).toBe(200)
  return (response.headers.get('set-cookie') ?? '').split(';')[0]
}

async function account(role: 'viewer' | 'manager' | 'admin', email: string) {
  const password = `${role}-password`
  const created = await inviteUser(authEnv(), { name: role, email, password })
  await bindings.IDENTITY_DB.prepare('UPDATE "user" SET role = ? WHERE id = ?').bind(role, created.user.id).run()
  return { id: created.user.id, email, password, cookie: await signIn(email, password) }
}

it('returns 401 without a session and 403 for a Viewer write', async () => {
  const missing = await send('/api/directory/companies', 'POST', { name: 'No Session' })
  expect(missing.status).toBe(401)
  expect(await missing.json()).toMatchObject({ code: 'UNAUTHENTICATED' })

  const viewer = await account('viewer', 'viewer@example.test')
  const before = await bindings.DIRECTORY_DB.prepare('SELECT COUNT(*) AS count FROM companies').first<{ count: number }>()
  const denied = await send('/api/directory/companies', 'POST', { name: 'Viewer Co' }, viewer.cookie)
  expect(denied.status).toBe(403)
  expect(await denied.json()).toMatchObject({ code: 'FORBIDDEN' })
  const after = await bindings.DIRECTORY_DB.prepare('SELECT COUNT(*) AS count FROM companies').first<{ count: number }>()
  expect(after?.count).toBe(before?.count)

  const listed = await send('/api/directory/companies', 'GET', undefined, viewer.cookie)
  expect(listed.status).toBe(200)
})

it('lets a Manager create a company and still rejects SYSTEM writes', async () => {
  const manager = await account('manager', 'manager@example.test')
  const created = await send('/api/directory/companies', 'POST', { name: 'Manager Co' }, manager.cookie)
  expect(created.status).toBe(201)

  const system = await send('/api/activities', 'POST', {
    companyId: '00000000-0000-4000-8000-000000000010',
    type: 'SYSTEM',
    body: 'hidden',
  }, manager.cookie)
  expect(system.status).toBe(403)
  expect(await system.json()).toMatchObject({ code: 'FORBIDDEN' })
})

it('rejects a revoked session and an unavailable Identity store', async () => {
  const admin = await account('admin', 'session-admin@example.test')
  const system = await send('/api/activities', 'POST', {
    companyId: '00000000-0000-4000-8000-000000000011',
    type: 'SYSTEM',
    body: 'hidden',
  }, admin.cookie)
  expect(system.status).toBe(403)
  await bindings.IDENTITY_DB.prepare('DELETE FROM "session" WHERE user_id = ?').bind(admin.id).run()
  const revoked = await send('/api/directory/companies', 'GET', undefined, admin.cookie)
  expect(revoked.status).toBe(401)

  const decision = await authorizeCommand({
    ...authEnv(),
    IDENTITY_DB: { prepare() { throw new Error('Simulated D1 unavailability') } } as unknown as D1Database,
  }, new Request(origin + '/api/directory/companies', { method: 'POST' }), '/api/directory/companies', 'POST')
  expect(decision).toMatchObject({ ok: false, status: 503, code: 'IDENTITY_UNAVAILABLE' })
})

it('keeps one active Admin when two Admins demote themselves', async () => {
  const first = await account('admin', 'admin-one@example.test')
  const second = await account('admin', 'admin-two@example.test')
  await bindings.IDENTITY_DB.prepare(
    `UPDATE "user" SET role = 'viewer' WHERE role = 'admin' AND id NOT IN (?, ?)`,
  ).bind(first.id, second.id).run()
  const [left, right] = await Promise.all([
    send(`/api/identity/users/${first.id}/role`, 'POST', { role: 'viewer' }, first.cookie),
    send(`/api/identity/users/${second.id}/role`, 'POST', { role: 'viewer' }, second.cookie),
  ])
  expect([left.status, right.status].sort()).toEqual([200, 409])
  const denied = [left, right].find(response => response.status === 409)
  expect(await denied?.json()).toMatchObject({ code: 'LAST_ADMIN' })

  const active = await bindings.IDENTITY_DB.prepare(
    `SELECT COUNT(*) AS count FROM "user" WHERE id IN (?, ?) AND role = 'admin' AND COALESCE(banned, 0) = 0`,
  ).bind(first.id, second.id).first<{ count: number }>()
  expect(active?.count).toBe(1)
  const audits = await bindings.IDENTITY_DB.prepare(
    `SELECT COUNT(*) AS count FROM verification
     WHERE identifier LIKE ? OR identifier LIKE ?`,
  ).bind(`auth-audit:${first.id}:%`, `auth-audit:${second.id}:%`).first<{ count: number }>()
  expect(audits?.count).toBe(1)
})

it('refuses to deactivate the last active Admin', async () => {
  const admin = await account('admin', 'last-admin@example.test')
  const extra = await account('admin', 'extra-admin@example.test')
  await bindings.IDENTITY_DB.prepare(
    `UPDATE "user" SET role = 'viewer' WHERE role = 'admin' AND id NOT IN (?, ?)`,
  ).bind(admin.id, extra.id).run()
  const removed = await send(`/api/identity/users/${extra.id}/deactivation`, 'POST', {}, admin.cookie)
  expect(removed.status).toBe(200)
  const blocked = await send(`/api/identity/users/${admin.id}/deactivation`, 'POST', {}, admin.cookie)
  expect(blocked.status).toBe(409)
  expect(await blocked.json()).toMatchObject({ code: 'LAST_ADMIN' })
  const row = await bindings.IDENTITY_DB.prepare(
    `SELECT role, COALESCE(banned, 0) AS banned FROM "user" WHERE id = ?`,
  ).bind(admin.id).first<{ role: string, banned: number }>()
  expect(row).toEqual({ role: 'admin', banned: 0 })
})
