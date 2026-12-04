import type { ResolveEntitiesResult } from '@crm/contracts/rpc'
import { lookupCompanyContact, type CompanyContactLookup } from '../../crm-directory/src/public-port'

export type { CompanyContactLookup }

export type DealReferenceResult =
  | { ok: true }
  | { ok: false; status: 422; code: 'INVALID_REFERENCE'; message: string }

export function lookupFromResolved(
  companyId: string,
  contactId: string | null,
  resolved: ResolveEntitiesResult,
): CompanyContactLookup {
  const company = resolved.companies[companyId]
  if (!company) return { company: 'ABSENT', contact: contactId ? 'ABSENT' : 'OMITTED' }
  if (!contactId) return { company: company.status, contact: 'OMITTED' }
  const contact = resolved.contacts[contactId]
  if (!contact) return { company: company.status, contact: 'ABSENT' }
  return {
    company: company.status,
    contact: contact.companyId === companyId ? 'OWNED' : 'FOREIGN',
  }
}

export function referenceFromLookup(lookup: CompanyContactLookup): DealReferenceResult {
  if (lookup.company === 'ARCHIVED') {
    return { ok: false, status: 422, code: 'INVALID_REFERENCE', message: 'Company is archived' }
  }
  if (lookup.company === 'ABSENT') {
    return { ok: false, status: 422, code: 'INVALID_REFERENCE', message: 'Company is not active' }
  }
  if (lookup.contact === 'FOREIGN' || lookup.contact === 'ABSENT') {
    return {
      ok: false,
      status: 422,
      code: 'INVALID_REFERENCE',
      message: 'Contact does not belong to the company',
    }
  }
  return { ok: true }
}

export async function checkDealReferences(
  db: D1Database,
  companyId: string,
  contactId: string | null,
): Promise<DealReferenceResult> {
  return referenceFromLookup(await lookupCompanyContact(db, companyId, contactId))
}
