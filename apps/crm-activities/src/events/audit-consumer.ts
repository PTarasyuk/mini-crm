import { parseEvent, type DomainEvent } from '@crm/contracts/events'

export type AuditMessage = {
  body: unknown
  ack(): void
  retry(): void
}

export type AuditOptions = {
  failMarker?: boolean
}

export async function recordCompanyAudit(
  db: D1Database,
  event: DomainEvent,
  options: AuditOptions = {},
) {
  if (event.eventType !== 'COMPANY_ARCHIVED') return
  const statements: D1PreparedStatement[] = [
    db.prepare(
      `insert into activities (
         id, company_id, deal_id, type, body, is_completed, due_at, created_at, event_id
       )
       select ?, ?, null, 'SYSTEM', ?, 0, null, ?, ?
       where not exists (select 1 from processed_events where event_id = ?)`,
    ).bind(
      crypto.randomUUID(),
      event.payload.companyId,
      `Company archived ${event.payload.name}`,
      event.occurredAt,
      event.eventId,
      event.eventId,
    ),
  ]
  statements.push(options.failMarker
    ? db.prepare('insert into processed_events (event_id, processed_at) values (null, ?)').bind(event.occurredAt)
    : db.prepare(
      `insert into processed_events (event_id, processed_at)
       select ?, ?
       where changes() = 1`,
    ).bind(event.eventId, event.occurredAt))
  await db.batch(statements)
}

export async function handleAuditMessage(
  db: D1Database,
  message: AuditMessage,
  options: AuditOptions = {},
) {
  try {
    const event = parseEvent(message.body)
    await recordCompanyAudit(db, event, options)
    message.ack()
  } catch {
    message.retry()
  }
}
