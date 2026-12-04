import { bindGroups } from '@crm/contracts/rpc'
import { and, eq, inArray } from 'drizzle-orm'
import { drizzle } from 'drizzle-orm/d1'
import { activities } from './schema'

const taskFilterBinds = 2

export async function companiesNeedingNextStep(
  db: D1Database,
  companyIds: readonly string[],
) {
  const groups = bindGroups(companyIds, taskFilterBinds)
  const needing = new Set<string>()
  if (groups.length === 0) return needing
  const database = drizzle(db)
  for (const group of groups) {
    const rows = await database.select({
      companyId: activities.companyId,
    }).from(activities).where(and(
      inArray(activities.companyId, group),
      eq(activities.type, 'TASK'),
      eq(activities.isCompleted, false),
    )).groupBy(activities.companyId)
    for (const row of rows) needing.add(row.companyId)
  }
  return needing
}
