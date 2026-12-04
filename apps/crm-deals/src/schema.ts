import { integer, sqliteTable, text } from 'drizzle-orm/sqlite-core'

export const deals = sqliteTable('deals', {
  id: text('id').primaryKey(),
  title: text('title').notNull(),
  amount: integer('amount').notNull(),
  currency: text('currency').notNull().default('USD'),
  stage: text('stage', {
    enum: ['NEW', 'QUALIFICATION', 'PROPOSAL', 'WON', 'LOST'],
  }).notNull().default('NEW'),
  closeReason: text('close_reason'),
  closedByEventId: text('closed_by_event_id'),
  closedFromStage: text('closed_from_stage'),
  companyId: text('company_id').notNull(),
  contactId: text('contact_id'),
  version: integer('version').notNull().default(1),
  updatedAt: text('updated_at').notNull(),
})
