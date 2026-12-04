import { sqliteTable, text } from 'drizzle-orm/sqlite-core'

export const processedEvents = sqliteTable('processed_events', {
  eventId: text('event_id').primaryKey(),
  processedAt: text('processed_at').notNull(),
})
