import type { Context, Next } from 'hono'
import { createWorkerAuth, type AuthEnv } from './auth'

export type AuthAppEnv = {
  Bindings: AuthEnv
  Variables: {
    actorId: string
    correlationId: string
  }
}

type Role = 'viewer' | 'manager' | 'admin'

export type AccessDecision =
  | { ok: true, actorId: string, role: Role }
  | { ok: false, status: 401 | 403 | 503, code: string, message: string }

const readRoles = new Set<Role>(['viewer', 'manager', 'admin'])
const writeRoles = new Set<Role>(['manager', 'admin'])

function isRole(value: unknown): value is Role {
  return value === 'viewer' || value === 'manager' || value === 'admin'
}

function denied(status: 401 | 403 | 503, code: string, message: string): AccessDecision {
  return { ok: false, status, code, message }
}

export async function authorizeCommand(
  env: AuthEnv,
  request: Request,
  path: string,
  method: string,
): Promise<AccessDecision> {
  try {
    await env.IDENTITY_DB.prepare('SELECT id FROM "user" LIMIT 1').first()
  } catch {
    return denied(503, 'IDENTITY_UNAVAILABLE', 'Identity data is unavailable')
  }

  let session: { user?: { id?: string, role?: unknown, banned?: unknown } } | null
  try {
    session = await createWorkerAuth(env).api.getSession({ headers: request.headers })
  } catch {
    return denied(503, 'IDENTITY_UNAVAILABLE', 'Identity data is unavailable')
  }

  const user = session?.user
  const banned = user?.banned === true || user?.banned === 1
  if (!user?.id || banned) {
    return denied(401, 'UNAUTHENTICATED', 'Sign in is required')
  }
  if (!isRole(user.role)) {
    return denied(403, 'FORBIDDEN', 'This action is not allowed')
  }

  const write = method !== 'GET' && method !== 'HEAD'
  if (path.startsWith('/api/identity')) {
    if (user.role !== 'admin') return denied(403, 'FORBIDDEN', 'Only an Admin can manage accounts')
  } else if (write) {
    if (!writeRoles.has(user.role)) return denied(403, 'FORBIDDEN', 'This action is not allowed')
  } else if (!readRoles.has(user.role)) {
    return denied(403, 'FORBIDDEN', 'This action is not allowed')
  }

  return { ok: true, actorId: user.id, role: user.role }
}

export async function requireCommandAccess(c: Context<AuthAppEnv>, next: Next) {
  const decision = await authorizeCommand(c.env, c.req.raw, c.req.path, c.req.method)
  if (!decision.ok) {
    return c.json({
      code: decision.code,
      message: decision.message,
      correlationId: c.get('correlationId'),
    }, decision.status)
  }
  c.set('actorId', decision.actorId)
  return next()
}
