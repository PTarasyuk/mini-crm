import { parseEvent, type DomainEvent } from '@crm/contracts/events'

export const companyArchiveQueues = [
  'directory-events-deals-q',
  'directory-events-activities-q',
] as const

type CompanyRow = {
  id: string
  name: string
  tax_id: string | null
  city: string | null
  status: 'ACTIVE' | 'ARCHIVED'
  version: number
  created_at: string
  updated_at: string
}

type EventRow = {
  event_id: string
  entity_version: number
  occurred_at: string
  correlation_id: string
  payload: string
}

export type ArchiveBody = {
  companyId: string
  status: 'ARCHIVED'
  version: number
  eventId: string
  delivery: 'PENDING'
}

export type ArchiveResult =
  | { httpStatus: 202 | 200, body: ArchiveBody, event: DomainEvent }
  | { httpStatus: 404 }

type ArchiveQueues = {
  deals?: { send(body: unknown): Promise<unknown> }
  activities?: { send(body: unknown): Promise<unknown> }
}

export async function publishArchive(queues: ArchiveQueues, event: unknown) {
  await Promise.all([queues.deals, queues.activities].map(async queue => {
    if (!queue) return
    try {
      await queue.send(event)
    } catch {
      // The saved delivery stays PENDING until a later dispatcher sends it.
    }
  }))
}

function transitionKey(companyId: string) {
  return `COMPANY_ARCHIVED:${companyId}`
}

async function readCompany(db: D1Database, companyId: string) {
  return db.prepare(
    `select id, name, tax_id, city, status, version, created_at, updated_at
     from companies where id = ?`,
  ).bind(companyId).first<CompanyRow>()
}

async function readEvent(db: D1Database, companyId: string) {
  return db.prepare(
    `select event_id, entity_version, occurred_at, correlation_id, payload
     from outbox_events where transition_key = ?`,
  ).bind(transitionKey(companyId)).first<EventRow>()
}

function archivedEvent(companyId: string, event: EventRow) {
  const parsed = parseEvent({
    eventId: event.event_id,
    eventType: 'COMPANY_ARCHIVED',
    schemaVersion: 1,
    aggregateType: 'Company',
    aggregateId: companyId,
    entityVersion: event.entity_version,
    occurredAt: event.occurred_at,
    correlationId: event.correlation_id,
    payload: JSON.parse(event.payload),
  })
  if (parsed.eventType !== 'COMPANY_ARCHIVED') throw new Error('Archive event has the wrong type')
  return {
    body: {
      companyId,
      status: 'ARCHIVED' as const,
      version: event.entity_version,
      eventId: event.event_id,
      delivery: 'PENDING' as const,
    },
    event: parsed,
  }
}

async function repeat(db: D1Database, companyId: string): Promise<ArchiveResult> {
  const event = await readEvent(db, companyId)
  if (!event) throw new Error('Archived company has no outbox event')
  return { httpStatus: 200, ...archivedEvent(companyId, event) }
}

export async function archiveCompany(
  db: D1Database,
  companyId: string,
  correlationId: string,
  queues: readonly string[] = companyArchiveQueues,
): Promise<ArchiveResult> {
  const current = await readCompany(db, companyId)
  if (!current) return { httpStatus: 404 }
  if (current.status === 'ARCHIVED') return repeat(db, companyId)

  const eventId = crypto.randomUUID()
  const occurredAt = new Date().toISOString()
  const entityVersion = current.version + 1
  const payload = {
    companyId,
    name: current.name,
    taxId: current.tax_id,
    city: current.city,
    status: 'ARCHIVED' as const,
    entityVersion,
    createdAt: current.created_at,
    updatedAt: occurredAt,
  }
  const event = parseEvent({
    eventId,
    eventType: 'COMPANY_ARCHIVED',
    schemaVersion: 1,
    aggregateType: 'Company',
    aggregateId: companyId,
    entityVersion,
    occurredAt,
    correlationId,
    payload,
  })
  if (event.eventType !== 'COMPANY_ARCHIVED') throw new Error('Archive event has the wrong type')

  const statements = [
    db.prepare(
      `update companies
       set status = 'ARCHIVED', version = version + 1, updated_at = ?
       where id = ? and status = 'ACTIVE' and version = ?`,
    ).bind(occurredAt, companyId, current.version),
    db.prepare(
      `insert into outbox_events (
         event_id, event_type, schema_version, aggregate_type, aggregate_id,
         entity_version, occurred_at, correlation_id, payload, transition_key
       )
       select ?, 'COMPANY_ARCHIVED', 1, 'Company', ?, ?, ?, ?, ?, ?
       where changes() = 1`,
    ).bind(
      eventId,
      companyId,
      entityVersion,
      occurredAt,
      correlationId,
      JSON.stringify(payload),
      transitionKey(companyId),
    ),
    ...queues.map(queue => db.prepare(
      `insert into outbox_deliveries (id, event_id, target_queue, status, attempts)
       select ?, event_id, ?, 'PENDING', 0
       from outbox_events
       where event_id = ?`,
    ).bind(crypto.randomUUID(), queue, eventId)),
  ]

  try {
    const [updated] = await db.batch(statements)
    if (updated?.meta.changes === 1) {
      const saved = await readEvent(db, companyId)
      if (!saved || saved.event_id !== eventId) throw new Error('Archive event was not saved')
      return { httpStatus: 202, ...archivedEvent(companyId, saved) }
    }
  } catch (error) {
    const afterFailure = await readCompany(db, companyId)
    if (afterFailure?.status === 'ARCHIVED') return repeat(db, companyId)
    throw error
  }

  const after = await readCompany(db, companyId)
  if (!after) return { httpStatus: 404 }
  if (after.status === 'ARCHIVED') return repeat(db, companyId)
  throw new Error('Archive did not change the active company')
}
