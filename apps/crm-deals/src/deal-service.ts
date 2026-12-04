import { eq } from 'drizzle-orm'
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
): Promise<DealRecord | DealFailure> {
  const id = crypto.randomUUID()
  const updatedAt = new Date().toISOString()
  const inserted = await db.prepare(
    `insert into deals (
       id, title, amount, currency, stage, company_id, contact_id, version, updated_at
     )
     select ?, ?, ?, ?, 'NEW', ?, ?, 1, ?
     where not exists (
       select 1 from company_projection
       where company_id = ? and status = 'ARCHIVED'
     )`,
  ).bind(
    id,
    input.title,
    input.amount,
    input.currency?.toUpperCase() ?? 'USD',
    input.companyId,
    input.contactId ?? null,
    updatedAt,
    input.companyId,
  ).run()
  if (inserted.meta.changes !== 1) {
    return failure(422, 'INVALID_REFERENCE', 'Company is archived')
  }
  const deal = await getDealRecord(db, id)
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
  const reopening = current.stage === 'LOST' && input.stage === 'QUALIFICATION'
  const closeReason = input.stage === 'LOST' ? (reason || null) : current.stage === 'LOST' ? null : current.closeReason
  const updatedAt = new Date().toISOString()
  const updated = await db.prepare(
    `update deals
     set stage = ?, amount = ?, close_reason = ?, version = version + 1, updated_at = ?
     where id = ? and version = ?
     ${reopening ? `and not exists (
       select 1 from company_projection
       where company_id = deals.company_id and status = 'ARCHIVED'
     )` : ''}`,
  ).bind(input.stage, amount, closeReason, updatedAt, id, current.version).run()
  if (updated.meta.changes !== 1) {
    if (reopening) {
      const archived = await db.prepare(
        `select 1 as found from company_projection
         where company_id = ? and status = 'ARCHIVED'`,
      ).bind(current.companyId).first()
      if (archived) return failure(422, 'INVALID_REFERENCE', 'Company is archived')
    }
    return failure(409, 'STAGE_CONFLICT', 'Deal was changed by another request')
  }
  const [deal] = await database.select().from(deals).where(eq(deals.id, id))
  if (!deal) throw new Error('Deal update returned no row')
  return deal
}
