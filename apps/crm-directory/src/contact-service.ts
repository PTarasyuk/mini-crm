import { and, eq } from 'drizzle-orm'
import { drizzle } from 'drizzle-orm/d1'
import { companies, contacts } from './schema'

export type CreateContact = {
  fullName: string
  phone?: string | null
  email?: string | null
  position?: string | null
}

function emptyToNull(value: string | null | undefined) {
  const trimmed = value?.trim()
  return trimmed ? trimmed : null
}

export async function listContacts(db: D1Database, companyId: string) {
  const database = drizzle(db)
  const [company] = await database.select({ id: companies.id }).from(companies)
    .where(eq(companies.id, companyId))
  if (!company) return null
  return database.select().from(contacts)
    .where(eq(contacts.companyId, companyId))
    .orderBy(contacts.fullName, contacts.id)
}

export async function createContact(db: D1Database, companyId: string, input: CreateContact) {
  const [contact] = await drizzle(db).insert(contacts).values({
    id: crypto.randomUUID(),
    companyId,
    fullName: input.fullName,
    phone: emptyToNull(input.phone),
    email: emptyToNull(input.email),
    position: emptyToNull(input.position),
  }).returning()
  return contact
}

export async function selectPrimaryContact(db: D1Database, companyId: string, contactId: string) {
  const database = drizzle(db)
  const [owned] = await database.select({ id: contacts.id }).from(contacts).where(and(
    eq(contacts.id, contactId),
    eq(contacts.companyId, companyId),
  ))
  if (!owned) return null
  const [, selected] = await database.batch([
    database.update(contacts).set({ isPrimary: false }).where(and(
      eq(contacts.companyId, companyId),
      eq(contacts.isPrimary, true),
    )),
    database.update(contacts).set({ isPrimary: true }).where(and(
      eq(contacts.id, contactId),
      eq(contacts.companyId, companyId),
    )).returning(),
  ])
  return selected[0] ?? null
}

export function isPrimaryConflict(error: unknown): boolean {
  if (!(error instanceof Error)) return false
  if (/contacts_one_primary_per_company/i.test(error.message)) return true
  if (/UNIQUE constraint failed:.*contacts\.company_id/i.test(error.message)) return true
  return error.cause !== error && isPrimaryConflict(error.cause)
}

export function isMissingCompany(error: unknown): boolean {
  if (!(error instanceof Error)) return false
  if (/FOREIGN KEY constraint failed/i.test(error.message)) return true
  return error.cause !== error && isMissingCompany(error.cause)
}
