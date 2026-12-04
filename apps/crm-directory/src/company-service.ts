import { eq, sql } from 'drizzle-orm'
import { drizzle } from 'drizzle-orm/d1'
import { normalizeTaxId } from './company-input'
import type { CreateCompany, UpdateCompany } from './company-input'
import { companies } from './schema'

export async function listCompanies(db: D1Database) {
  return drizzle(db).select().from(companies).orderBy(companies.name, companies.id)
}

export async function createCompany(db: D1Database, input: CreateCompany) {
  const now = new Date().toISOString()
  const [company] = await drizzle(db).insert(companies).values({
    id: crypto.randomUUID(),
    name: input.name,
    taxId: normalizeTaxId(input.taxId),
    city: input.city || null,
    createdAt: now,
    updatedAt: now,
  }).returning()
  return company
}

export async function updateCompany(db: D1Database, id: string, input: UpdateCompany) {
  const [company] = await drizzle(db).update(companies).set({
    ...(input.name !== undefined ? { name: input.name } : {}),
    ...(input.taxId !== undefined ? { taxId: normalizeTaxId(input.taxId) } : {}),
    ...(input.city !== undefined ? { city: input.city || null } : {}),
    version: sql`${companies.version} + 1`,
    updatedAt: new Date().toISOString(),
  }).where(eq(companies.id, id)).returning()
  return company
}

export function isTaxIdConflict(error: unknown): boolean {
  if (!(error instanceof Error)) return false
  if (/UNIQUE constraint failed:\s*companies\.tax_id/i.test(error.message)) return true
  return error.cause !== error && isTaxIdConflict(error.cause)
}
