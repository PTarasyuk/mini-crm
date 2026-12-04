import { Hono } from 'hono'
import type { Context } from 'hono'
import { createWorkerAuth, type AuthEnv } from './auth'
import type { AuthAppEnv } from './authorize'

export type AccountRole = 'viewer' | 'manager' | 'admin'

export class AccessError extends Error {
  constructor(
    readonly status: 400 | 403 | 404 | 409 | 503,
    readonly code: string,
    message: string,
  ) {
    super(message)
  }
}

type AccountRow = { role: string | null, banned: number }

const guardedRoleSql = `
UPDATE "user" AS target
SET role = ?
WHERE target.id = ?
  AND target.role = 'admin'
  AND COALESCE(target.banned, 0) = 0
  AND EXISTS (
    SELECT 1
    FROM "user" AS other
    WHERE other.id <> target.id
      AND other.role = 'admin'
      AND COALESCE(other.banned, 0) = 0
  )
RETURNING id
`

const plainRoleSql = `
UPDATE "user" AS target
SET role = ?
WHERE target.id = ?
  AND COALESCE(target.role, '') <> 'admin'
  AND COALESCE(target.banned, 0) = 0
RETURNING id
`

const guardedBanSql = `
UPDATE "user" AS target
SET banned = 1
WHERE target.id = ?
  AND target.role = 'admin'
  AND COALESCE(target.banned, 0) = 0
  AND EXISTS (
    SELECT 1
    FROM "user" AS other
    WHERE other.id <> target.id
      AND other.role = 'admin'
      AND COALESCE(other.banned, 0) = 0
  )
RETURNING id
`

const plainBanSql = `
UPDATE "user" AS target
SET banned = 1
WHERE target.id = ?
  AND COALESCE(target.role, '') <> 'admin'
  AND COALESCE(target.banned, 0) = 0
RETURNING id
`

const auditSql = `
INSERT INTO verification (id, identifier, value, expires_at, created_at, updated_at)
SELECT ?, ?, ?, ?, ?, ?
WHERE changes() > 0
`

const revokeSql = `
DELETE FROM "session"
WHERE user_id = ?
  AND changes() > 0
`

function isRole(value: unknown): value is AccountRole {
  return value === 'viewer' || value === 'manager' || value === 'admin'
}

async function assertActiveAdmin(env: AuthEnv, actorId: string) {
  let actor: { id: string } | null
  try {
    actor = await env.IDENTITY_DB.prepare(
      `SELECT id FROM "user" WHERE id = ? AND role = 'admin' AND COALESCE(banned, 0) = 0`,
    ).bind(actorId).first<{ id: string }>()
  } catch {
    throw new AccessError(503, 'IDENTITY_UNAVAILABLE', 'Identity data is unavailable')
  }
  if (!actor) throw new AccessError(403, 'FORBIDDEN', 'Only an Admin can manage accounts')
}

async function readAccount(env: AuthEnv, userId: string) {
  try {
    return await env.IDENTITY_DB.prepare(
      `SELECT role, COALESCE(banned, 0) AS banned FROM "user" WHERE id = ?`,
    ).bind(userId).first<AccountRow>()
  } catch {
    throw new AccessError(503, 'IDENTITY_UNAVAILABLE', 'Identity data is unavailable')
  }
}

async function commitChange(
  env: AuthEnv,
  statement: string,
  values: unknown[],
  targetId: string,
  auditId: string,
  audit: unknown[],
) {
  try {
    await env.IDENTITY_DB.batch([
      env.IDENTITY_DB.prepare(statement).bind(...values),
      env.IDENTITY_DB.prepare(auditSql).bind(...audit),
      env.IDENTITY_DB.prepare(revokeSql).bind(targetId),
    ])
    return await env.IDENTITY_DB.prepare('SELECT id FROM verification WHERE id = ?')
      .bind(auditId).first<{ id: string }>()
  } catch {
    throw new AccessError(503, 'IDENTITY_UNAVAILABLE', 'Identity data is unavailable')
  }
}

function auditValues(actorId: string, targetId: string, change: string, role: string | null) {
  const auditId = crypto.randomUUID()
  const now = Date.now()
  return {
    auditId,
    values: [
      auditId,
      `auth-audit:${targetId}:${auditId}`,
      JSON.stringify({ actorId, targetId, change, role }),
      now + 365 * 24 * 60 * 60 * 1000,
      now,
      now,
    ],
  }
}

async function unchangedResult(env: AuthEnv, targetId: string, removingAdmin: boolean) {
  const current = await readAccount(env, targetId)
  if (!current) throw new AccessError(404, 'NOT_FOUND', 'Account not found')
  if (removingAdmin && current.role === 'admin' && current.banned === 0) {
    throw new AccessError(409, 'LAST_ADMIN', 'The last active Admin cannot be removed')
  }
  throw new AccessError(404, 'NOT_FOUND', 'Account not found')
}

export async function changeUserRole(
  env: AuthEnv,
  actorId: string,
  targetId: string,
  role: AccountRole,
) {
  await assertActiveAdmin(env, actorId)
  const target = await readAccount(env, targetId)
  if (!target) throw new AccessError(404, 'NOT_FOUND', 'Account not found')
  const removingAdmin = target.role === 'admin' && target.banned === 0 && role !== 'admin'
  const audit = auditValues(actorId, targetId, 'role', role)
  const saved = await commitChange(
    env,
    removingAdmin ? guardedRoleSql : plainRoleSql,
    [role, targetId],
    targetId,
    audit.auditId,
    audit.values,
  )
  if (!saved) await unchangedResult(env, targetId, removingAdmin)
  return { id: targetId, role }
}

export async function deactivateAccount(env: AuthEnv, actorId: string, targetId: string) {
  const target = await readAccount(env, targetId)
  if (!target) throw new AccessError(404, 'NOT_FOUND', 'Account not found')
  const removingAdmin = target.role === 'admin' && target.banned === 0
  const audit = auditValues(actorId, targetId, 'deactivation', target.role)
  const saved = await commitChange(
    env,
    removingAdmin ? guardedBanSql : plainBanSql,
    [targetId],
    targetId,
    audit.auditId,
    audit.values,
  )
  if (!saved) await unchangedResult(env, targetId, removingAdmin)
}

export async function inviteManagedUser(
  env: AuthEnv,
  actorId: string,
  invitation: { name: string, email: string, password: string, role: AccountRole },
) {
  await assertActiveAdmin(env, actorId)
  try {
    const created = await createWorkerAuth(env).api.createUser({
      body: {
        name: invitation.name,
        email: invitation.email,
        password: invitation.password,
        ...(invitation.role === 'admin' ? { role: 'admin' as const } : {}),
        data: { emailVerified: true },
      },
    })
    await env.IDENTITY_DB.prepare('UPDATE "user" SET role = ? WHERE id = ?')
      .bind(invitation.role, created.user.id).run()
    return { id: created.user.id, email: created.user.email, role: invitation.role }
  } catch (error) {
    if (error instanceof AccessError) throw error
    throw new AccessError(503, 'IDENTITY_UNAVAILABLE', 'Identity data is unavailable')
  }
}

function problem(c: Context<AuthAppEnv>, error: unknown) {
  if (error instanceof AccessError) {
    return c.json({
      code: error.code,
      message: error.message,
      correlationId: c.get('correlationId'),
    }, error.status)
  }
  return c.json({
    code: 'IDENTITY_UNAVAILABLE',
    message: 'Identity data is unavailable',
    correlationId: c.get('correlationId'),
  }, 503)
}

async function body(c: Context<AuthAppEnv>) {
  return c.req.json().catch(() => undefined) as Promise<unknown>
}

export function createIdentityRoutes() {
  const routes = new Hono<AuthAppEnv>()
  routes.post('/invitations', async c => {
    const input = await body(c)
    const record = input && typeof input === 'object' ? input as Record<string, unknown> : {}
    if (typeof record.name !== 'string' || typeof record.email !== 'string'
      || typeof record.password !== 'string' || !isRole(record.role)) {
      return c.json({
        code: 'INVALID_INPUT',
        message: 'Invalid invitation',
        correlationId: c.get('correlationId'),
      }, 400)
    }
    try {
      const user = await inviteManagedUser(c.env, c.get('actorId'), {
        name: record.name,
        email: record.email,
        password: record.password,
        role: record.role,
      })
      return c.json(user, 201)
    } catch (error) {
      return problem(c, error)
    }
  })
  routes.post('/users/:userId/role', async c => {
    const input = await body(c)
    const role = input && typeof input === 'object' ? (input as { role?: unknown }).role : undefined
    if (!isRole(role)) {
      return c.json({
        code: 'INVALID_INPUT',
        message: 'Invalid role',
        correlationId: c.get('correlationId'),
      }, 400)
    }
    try {
      const user = await changeUserRole(c.env, c.get('actorId'), c.req.param('userId'), role)
      return c.json(user, 200)
    } catch (error) {
      return problem(c, error)
    }
  })
  routes.post('/users/:userId/deactivation', async c => {
    try {
      await assertActiveAdmin(c.env, c.get('actorId'))
      await deactivateAccount(c.env, c.get('actorId'), c.req.param('userId'))
      return c.json({ id: c.req.param('userId'), deactivated: true }, 200)
    } catch (error) {
      return problem(c, error)
    }
  })
  return routes
}
