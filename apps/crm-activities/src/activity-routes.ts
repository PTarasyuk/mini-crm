import { readCorrelationId } from '@crm/contracts/rpc'
import { Hono } from 'hono'
import type { Context } from 'hono'
import { z } from 'zod'
import { completeActivity, createActivity, isActivityFailure, listActivities } from './activity-service'

type ActivityEnv = { Bindings: { DB: D1Database } }

type ErrorStatus = 400 | 403 | 404 | 503

const createActivityInput = z.object({
  companyId: z.uuid(),
  dealId: z.uuid().nullable().optional(),
  type: z.enum(['NOTE', 'CALL', 'TASK']),
  body: z.string().trim().min(1),
  dueAt: z.string().trim().min(1).nullable().optional(),
}).strict()

function problem(
  c: Context<ActivityEnv>,
  status: ErrorStatus,
  code: string,
  message: string,
  fieldErrors?: Record<string, string[] | undefined>,
) {
  const payload = { code, message, correlationId: readCorrelationId(c.req.header('x-correlation-id')) }
  return c.json(fieldErrors && Object.keys(fieldErrors).length
    ? { ...payload, fieldErrors }
    : payload, status)
}

function isSystemAttempt(value: unknown) {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value)
    && (value as { type?: unknown }).type === 'SYSTEM'
}

export function createActivityRoutes() {
  const routes = new Hono<ActivityEnv>()
  routes.get('/', async c => {
    const companyId = c.req.query('companyId')
    if (companyId !== undefined) {
      const parsed = z.uuid().safeParse(companyId)
      if (!parsed.success) {
        return problem(c, 400, 'INVALID_INPUT', 'Invalid company ID',
          { companyId: ['Expected a UUID'] })
      }
    }
    try {
      return c.json(await listActivities(c.env.DB, companyId), 200)
    } catch {
      return problem(c, 503, 'STORE_UNAVAILABLE', 'Activity data is unavailable')
    }
  })
  routes.post('/', async c => {
    const raw = await c.req.json().catch(() => undefined)
    if (isSystemAttempt(raw)) {
      return problem(c, 403, 'FORBIDDEN', 'SYSTEM activities cannot be changed')
    }
    const input = createActivityInput.safeParse(raw)
    if (!input.success) {
      return problem(c, 400, 'INVALID_INPUT', 'Invalid activity data',
        z.flattenError(input.error).fieldErrors)
    }
    try {
      const activity = await createActivity(c.env.DB, input.data)
      if (isActivityFailure(activity)) {
        return problem(c, activity.status, activity.code, activity.message)
      }
      return c.json(activity, 201)
    } catch {
      return problem(c, 503, 'STORE_UNAVAILABLE', 'Activity data is unavailable')
    }
  })
  routes.post('/:activityId/complete', async c => {
    const activityId = z.uuid().safeParse(c.req.param('activityId'))
    if (!activityId.success) {
      return problem(c, 400, 'INVALID_INPUT', 'Invalid activity ID',
        { activityId: ['Expected a UUID'] })
    }
    try {
      const activity = await completeActivity(c.env.DB, activityId.data)
      if (isActivityFailure(activity)) {
        return problem(c, activity.status, activity.code, activity.message)
      }
      return c.json(activity, 200)
    } catch {
      return problem(c, 503, 'STORE_UNAVAILABLE', 'Activity data is unavailable')
    }
  })
  return routes
}
