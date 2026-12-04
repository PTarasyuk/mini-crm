type OutboxEvent = {
  eventId: string
  eventType: string
  schemaVersion: number
  aggregateType: string
  aggregateId: string
  entityVersion: number
  occurredAt: string
  correlationId: string
  payload: string
  transitionKey: string
}

export async function writeOutbox(
  db: D1Database,
  event: OutboxEvent,
  queues: readonly string[],
) {
  await db.batch([
    db.prepare(
      `insert into outbox_events (
         event_id, event_type, schema_version, aggregate_type, aggregate_id,
         entity_version, occurred_at, correlation_id, payload, transition_key
       ) values (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    ).bind(
      event.eventId,
      event.eventType,
      event.schemaVersion,
      event.aggregateType,
      event.aggregateId,
      event.entityVersion,
      event.occurredAt,
      event.correlationId,
      event.payload,
      event.transitionKey,
    ),
    ...queues.map(queue => db.prepare(
      `insert into outbox_deliveries (id, event_id, target_queue, status, attempts)
       select ?, event_id, ?, 'PENDING', 0
       from outbox_events
       where event_id = ?`,
    ).bind(crypto.randomUUID(), queue, event.eventId)),
  ])
}
