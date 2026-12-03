import { eq } from 'drizzle-orm'
import { drizzle } from 'drizzle-orm/d1'
import { activities } from './schema'

type ClientActivityType = 'NOTE' | 'CALL' | 'TASK'
export type ActivityRecord = typeof activities.$inferSelect

export type CreateActivityInput = {
  companyId: string
  dealId?: string | null
  type: ClientActivityType
  body: string
  dueAt?: string | null
}

export type ActivityFailure = {
  status: 400 | 403 | 404
  code: 'INVALID_INPUT' | 'FORBIDDEN' | 'NOT_FOUND'
  message: string
}

function failure(
  status: ActivityFailure['status'],
  code: ActivityFailure['code'],
  message: string,
): ActivityFailure {
  return { status, code, message }
}

export function isActivityFailure(
  result: ActivityRecord | ActivityFailure,
): result is ActivityFailure {
  return 'code' in result
}

function utcIso(value: string) {
  const parsed = new Date(value)
  if (Number.isNaN(parsed.getTime())) return undefined
  return parsed.toISOString()
}

export async function listActivities(db: D1Database, companyId?: string) {
  const query = drizzle(db).select().from(activities)
  const scoped = companyId
    ? query.where(eq(activities.companyId, companyId))
    : query
  return scoped.orderBy(activities.createdAt, activities.id)
}

export async function createActivity(
  db: D1Database,
  input: CreateActivityInput,
): Promise<ActivityRecord | ActivityFailure> {
  const dueAt = input.dueAt == null ? null : utcIso(input.dueAt)
  if (input.dueAt != null && dueAt === undefined) {
    return failure(400, 'INVALID_INPUT', 'dueAt must be a valid date')
  }
  const [activity] = await drizzle(db).insert(activities).values({
    id: crypto.randomUUID(),
    companyId: input.companyId,
    dealId: input.dealId ?? null,
    type: input.type,
    body: input.body,
    dueAt,
    createdAt: new Date().toISOString(),
  }).returning()
  if (!activity) throw new Error('Activity insert returned no row')
  return activity
}

export async function completeActivity(
  db: D1Database,
  id: string,
): Promise<ActivityRecord | ActivityFailure> {
  const database = drizzle(db)
  const [current] = await database.select().from(activities).where(eq(activities.id, id))
  if (!current) return failure(404, 'NOT_FOUND', 'Activity not found')
  if (current.type === 'SYSTEM') {
    return failure(403, 'FORBIDDEN', 'SYSTEM activities cannot be changed')
  }
  if (current.type !== 'TASK') {
    return failure(400, 'INVALID_INPUT', 'Only a TASK can be completed')
  }
  if (current.isCompleted) return current
  const [updated] = await database.update(activities).set({
    isCompleted: true,
  }).where(eq(activities.id, id)).returning()
  if (!updated) throw new Error('Activity update returned no row')
  return updated
}
