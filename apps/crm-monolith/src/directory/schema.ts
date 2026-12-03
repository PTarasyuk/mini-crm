import { sql } from 'drizzle-orm'
import { integer, sqliteTable, text, uniqueIndex } from 'drizzle-orm/sqlite-core'

export const companies = sqliteTable('companies', {
  id: text('id').primaryKey(),
  name: text('name').notNull(),
  taxId: text('tax_id').unique(),
  city: text('city'),
  status: text('status', { enum: ['ACTIVE', 'ARCHIVED'] })
    .notNull().default('ACTIVE'),
  version: integer('version').notNull().default(1),
  createdAt: text('created_at').notNull(),
  updatedAt: text('updated_at').notNull(),
})

export const contacts = sqliteTable('contacts', {
  id: text('id').primaryKey(),
  companyId: text('company_id').notNull()
    .references(() => companies.id, { onDelete: 'cascade' }),
  fullName: text('full_name').notNull(),
  phone: text('phone'),
  email: text('email'),
  position: text('position'),
  isPrimary: integer('is_primary', { mode: 'boolean' }).notNull().default(false),
}, table => [
  uniqueIndex('contacts_one_primary_per_company')
    .on(table.companyId)
    .where(sql`${table.isPrimary} = 1`),
])
