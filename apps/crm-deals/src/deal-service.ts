import { and, eq } from 'drizzle-orm'
import { drizzle } from 'drizzle-orm/d1'
import { referenceFromLookup, type CompanyContactLookup } from './deal-references'
import { isStageEdgeAllowed } from './deal-stage-policy'
import { deals } from './schema'

type DealStage = (typeof deals.$inferSelect)['stage']
export type DealRecord = typeof deals.$inferSelect

export type CreateDealInput = {
  title: string
  amount: number
  currency?: string
  companyId: string
  contactId?: string | null
}

export type ChangeStageInput = {
  stage: DealStage
  amount?: number
  reason?: string
}

export type DealFailure = {
  status: 404 | 409 | 422
  code: 'NOT_FOUND' | 'STAGE_CONFLICT' | 'INVALID_REFERENCE'
  message: string
}

function failure(
  status: DealFailure['status'],
  code: DealFailure['code'],
  message: string,
): DealFailure {
  return { status, code, message }
}

export function isDealFailure(result: DealRecord | DealFailure): result is DealFailure {
  return 'code' in result
}

export async function listDealRecords(db: D1Database): Promise<DealRecord[]> {
  return drizzle(db).select().from(deals).orderBy(deals.updatedAt, deals.id)
}

export async function getDealRecord(db: D1Database, id: string): Promise<DealRecord | null> {
  const [deal] = await drizzle(db).select().from(deals).where(eq(deals.id, id))
  return deal ?? null
}

export async function createDealRecord(
  db: D1Database,
  input: CreateDealInput,
): Promise<DealRecord> {
  const [deal] = await drizzle(db).insert(deals).values({
    id: crypto.randomUUID(),
    title: input.title,
    amount: input.amount,
    currency: input.currency?.toUpperCase() ?? 'USD',
    companyId: input.companyId,
    contactId: input.contactId ?? null,
    updatedAt: new Date().toISOString(),
  }).returning()
  if (!deal) throw new Error('Deal insert returned no row')
  return deal
}

export async function changeDealStageRecord(
  db: D1Database,
  id: string,
  input: ChangeStageInput,
  lookup: CompanyContactLookup,
): Promise<DealRecord | DealFailure> {
  const database = drizzle(db)
  const [current] = await database.select().from(deals).where(eq(deals.id, id))
  if (!current) return failure(404, 'NOT_FOUND', 'Deal not found')
  const closed = current.stage === 'WON' || current.stage === 'LOST'
  if (closed && input.amount !== undefined && input.amount !== current.amount) {
    return failure(409, 'STAGE_CONFLICT', 'Closed deal amount cannot change')
  }
  if (!isStageEdgeAllowed(current.stage, input.stage)) {
    return failure(409, 'STAGE_CONFLICT', 'Stage transition is not allowed')
  }
  const amount = input.amount ?? current.amount
  if ((input.stage === 'PROPOSAL' || input.stage === 'WON') && amount <= 0) {
    return failure(409, 'STAGE_CONFLICT', 'Stage requires a positive amount')
  }
  const reason = input.reason?.trim() ?? ''
  if (current.stage === 'LOST' && input.stage === 'QUALIFICATION' && reason.length === 0) {
    return failure(409, 'STAGE_CONFLICT', 'Reopening a lost deal requires a reason')
  }
  const reference = referenceFromLookup(lookup)
  if (!reference.ok) return reference
  const [updated] = await database.update(deals).set({
    stage: input.stage,
    amount,
    closeReason: input.stage === 'LOST' ? (reason || null) : current.stage === 'LOST' ? null : current.closeReason,
    version: current.version + 1,
    updatedAt: new Date().toISOString(),
  }).where(and(
    eq(deals.id, id),
    eq(deals.version, current.version),
  )).returning()
  if (!updated) return failure(409, 'STAGE_CONFLICT', 'Deal was changed by another request')
  return updated
}
