import { integer, sqliteTable, text } from 'drizzle-orm/sqlite-core'

export const activities = sqliteTable('activities', {
  id: text('id').primaryKey(),
  companyId: text('company_id').notNull(),
  dealId: text('deal_id'),
  type: text('type', { enum: ['NOTE', 'CALL', 'TASK', 'SYSTEM'] }).notNull(),
  body: text('body').notNull(),
  isCompleted: integer('is_completed', { mode: 'boolean' })
    .notNull().default(false),
  dueAt: text('due_at'),
  createdAt: text('created_at').notNull(),
  eventId: text('event_id').unique(),
})
