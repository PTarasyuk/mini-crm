import { integer, sqliteTable, text, uniqueIndex } from 'drizzle-orm/sqlite-core'

export const outboxEvents = sqliteTable('outbox_events', {
  eventId: text('event_id').primaryKey(),
  eventType: text('event_type').notNull(),
  schemaVersion: integer('schema_version').notNull(),
  aggregateType: text('aggregate_type').notNull(),
  aggregateId: text('aggregate_id').notNull(),
  entityVersion: integer('entity_version').notNull(),
  occurredAt: text('occurred_at').notNull(),
  correlationId: text('correlation_id').notNull(),
  payload: text('payload').notNull(),
  transitionKey: text('transition_key').notNull().unique(),
})

export const outboxDeliveries = sqliteTable('outbox_deliveries', {
  id: text('id').primaryKey(),
  eventId: text('event_id').notNull().references(() => outboxEvents.eventId),
  targetQueue: text('target_queue').notNull(),
  status: text('status', { enum: ['PENDING', 'PROCESSING', 'PUBLISHED', 'FAILED'] })
    .notNull().default('PENDING'),
  attempts: integer('attempts').notNull().default(0),
  nextAttemptAt: text('next_attempt_at'),
  leaseUntil: text('lease_until'),
  leaseToken: text('lease_token'),
}, table => [
  uniqueIndex('outbox_deliveries_event_queue_unique').on(table.eventId, table.targetQueue),
])
