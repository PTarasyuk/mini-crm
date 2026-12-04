import { and, eq, inArray } from 'drizzle-orm'
import { drizzle } from 'drizzle-orm/d1'
import { activities } from './schema'

export async function companiesNeedingNextStep(
  db: D1Database,
  companyIds: readonly string[],
) {
  const ids = [...new Set(companyIds)]
  if (ids.length === 0) return new Set<string>()
  const rows = await drizzle(db).select({
    companyId: activities.companyId,
  }).from(activities).where(and(
    inArray(activities.companyId, ids),
    eq(activities.type, 'TASK'),
    eq(activities.isCompleted, false),
  )).groupBy(activities.companyId)
  return new Set(rows.map(row => row.companyId))
}
