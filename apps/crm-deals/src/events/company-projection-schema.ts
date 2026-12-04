import { integer, sqliteTable, text } from 'drizzle-orm/sqlite-core'

export const companyProjection = sqliteTable('company_projection', {
  companyId: text('company_id').primaryKey(),
  status: text('status', { enum: ['ACTIVE', 'ARCHIVED'] }).notNull(),
  entityVersion: integer('entity_version').notNull(),
  processedEventId: text('processed_event_id'),
})
