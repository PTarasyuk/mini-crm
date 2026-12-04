import { eq } from 'drizzle-orm'
import { drizzle } from 'drizzle-orm/d1'
import { companies, contacts } from './schema'

export type CompanyPresence = 'ACTIVE' | 'ARCHIVED' | 'ABSENT'
export type ContactPresence = 'OWNED' | 'FOREIGN' | 'ABSENT' | 'OMITTED'

// Lookup Deals receives before it maps a bad reference to HTTP 422.
export type CompanyContactLookup = {
  company: CompanyPresence
  contact: ContactPresence
}

export async function lookupCompanyContact(
  db: D1Database,
  companyId: string,
  contactId: string | null,
): Promise<CompanyContactLookup> {
  const database = drizzle(db)
  const [company] = await database.select({ status: companies.status }).from(companies)
    .where(eq(companies.id, companyId))
  if (!company) {
    return { company: 'ABSENT', contact: contactId ? 'ABSENT' : 'OMITTED' }
  }
  if (!contactId) return { company: company.status, contact: 'OMITTED' }
  const [contact] = await database.select({ companyId: contacts.companyId }).from(contacts)
    .where(eq(contacts.id, contactId))
  const contactPresence: ContactPresence = !contact
    ? 'ABSENT'
    : contact.companyId === companyId ? 'OWNED' : 'FOREIGN'
  return { company: company.status, contact: contactPresence }
}

export { listCompanies } from './company-service'
export type { CompanyEnv } from './company-routes'
