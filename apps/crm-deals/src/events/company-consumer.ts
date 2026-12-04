import {
  parseEvent,
  type DomainEvent,
} from '@crm/contracts/events'
import { readCompanyProjection, upsertCompanyProjection } from './company-projection'

const CHUNK_SIZE = 20
const DEAL_QUEUE = 'deals-events-activities-q'
const CLOSE_REASON = 'Company archived'

export type ArchiveOutcome = 'ack' | 'retry'

export type CompanyMessage = {
  body: unknown
  ack(): void
  retry(): void
}

export type ConsumeOptions = {
  failChunk?: number
}

type OpenDeal = { id: string }

export function archiveChunkBindCount(size: number) {
  return size * 2 + 4
}

function bindStatement(statement: D1PreparedStatement, values: readonly unknown[]) {
  if (values.length > 90) throw new Error('A statement exceeds the 90 bound-parameter limit')
  return statement.bind(...values)
}

function chunkStatements(db: D1Database, event: DomainEvent, openDeals: readonly OpenDeal[]) {
  if (event.eventType !== 'COMPANY_ARCHIVED') throw new Error('Archive chunks require COMPANY_ARCHIVED')
  const pairs = openDeals.map(deal => ({
    dealId: deal.id,
    eventId: crypto.randomUUID(),
    deliveryId: crypto.randomUUID(),
  }))
  const pairBinds = pairs.flatMap(pair => [pair.dealId, pair.eventId])
  const contextBinds = [event.payload.companyId, event.eventId, event.occurredAt, event.correlationId]
  if (pairBinds.length + contextBinds.length !== archiveChunkBindCount(pairs.length)) {
    throw new Error('Archive chunk bind count does not match the pair budget')
  }
  const update = bindStatement(db.prepare(
    `update deals
     set stage = 'LOST',
         close_reason = '${CLOSE_REASON}',
         closed_by_event_id = ?,
         closed_from_stage = stage,
         version = version + 1,
         updated_at = ?
     where company_id = ?
       and stage not in ('WON', 'LOST')
       and id in (${pairs.map(() => '?').join(', ')})`,
  ), [event.eventId, event.occurredAt, event.payload.companyId, ...pairs.map(pair => pair.dealId)])
  const inserts = pairs.flatMap(pair => {
    const eventInsert = bindStatement(db.prepare(
      `insert into outbox_events (
         event_id, event_type, schema_version, aggregate_type, aggregate_id,
         entity_version, occurred_at, correlation_id, payload, transition_key
       )
       select ?, 'DEAL_STAGE_CHANGED', 1, 'Deal', deals.id, deals.version, ?, ?,
              json_object(
                'dealId', deals.id,
                'title', deals.title,
                'companyId', deals.company_id,
                'contactId', deals.contact_id,
                'amount', deals.amount,
                'currency', deals.currency,
                'stage', deals.stage,
                'closeReason', deals.close_reason,
                'closedByEventId', deals.closed_by_event_id,
                'closedFromStage', deals.closed_from_stage,
                'entityVersion', deals.version,
                'updatedAt', deals.updated_at,
                'oldStage', deals.closed_from_stage,
                'newStage', deals.stage,
                'reason', deals.close_reason
              ),
              'DEAL_STAGE_CHANGED:' || deals.id || ':' || ?
       from deals
       where deals.id = ?
         and deals.company_id = ?
         and deals.stage = 'LOST'
         and deals.closed_by_event_id = ?
         and not exists (
           select 1 from outbox_events existing
           where existing.transition_key = 'DEAL_STAGE_CHANGED:' || deals.id || ':' || ?
         )`,
    ), [
      pair.eventId,
      event.occurredAt,
      event.correlationId,
      event.eventId,
      pair.dealId,
      event.payload.companyId,
      event.eventId,
      event.eventId,
    ])
    const deliveryInsert = bindStatement(db.prepare(
      `insert into outbox_deliveries (id, event_id, target_queue, status, attempts)
       select ?, event_id, '${DEAL_QUEUE}', 'PENDING', 0
       from outbox_events
       where event_id = ?
         and not exists (
           select 1 from outbox_deliveries existing
           where existing.event_id = outbox_events.event_id
             and existing.target_queue = '${DEAL_QUEUE}'
         )`,
    ), [pair.deliveryId, pair.eventId])
    return [eventInsert, deliveryInsert]
  })
  return [update, ...inserts]
}

async function listOpenDeals(db: D1Database, companyId: string) {
  const rows = await db.prepare(
    `select id from deals
     where company_id = ? and stage not in ('WON', 'LOST')
     order by id
     limit ${CHUNK_SIZE}`,
  ).bind(companyId).all<OpenDeal>()
  return rows.results
}

export async function consumeCompanyArchive(
  db: D1Database,
  event: DomainEvent,
  options: ConsumeOptions = {},
): Promise<ArchiveOutcome> {
  if (event.aggregateType !== 'Company') return 'retry'
  const current = await readCompanyProjection(db, event.aggregateId)
  if (current && event.entityVersion < current.entity_version) return 'ack'
  const status = event.eventType === 'COMPANY_ARCHIVED' ? 'ARCHIVED' : event.payload.status
  await upsertCompanyProjection(db, event.aggregateId, status, event.entityVersion)
  if (event.eventType !== 'COMPANY_ARCHIVED') return 'ack'

  let chunk = 0
  while (true) {
    const openDeals = await listOpenDeals(db, event.payload.companyId)
    if (openDeals.length === 0) break
    chunk += 1
    const statements = chunkStatements(db, event, openDeals)
    if (options.failChunk === chunk) {
      statements.push(db.prepare('insert into outbox_events (event_id) values (null)'))
      try {
        await db.batch(statements)
      } catch {
        return 'retry'
      }
    } else {
      await db.batch(statements)
    }
  }

  await db.prepare(
    `update company_projection
     set processed_event_id = ?
     where company_id = ? and processed_event_id is null`,
  ).bind(event.eventId, event.payload.companyId).run()
  return 'ack'
}

export async function handleCompanyMessage(
  db: D1Database,
  message: CompanyMessage,
  options: ConsumeOptions = {},
) {
  try {
    const event = parseEvent(message.body)
    const outcome = await consumeCompanyArchive(db, event, options)
    if (outcome === 'ack') message.ack()
    else message.retry()
  } catch {
    message.retry()
  }
}
