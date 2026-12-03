import { lookupCompanyContact } from '../directory/public-port'

export type DealReferenceResult =
  | { ok: true }
  | { ok: false; status: 422; code: 'INVALID_REFERENCE'; message: string }

export async function checkDealReferences(
  db: D1Database,
  companyId: string,
  contactId: string | null,
): Promise<DealReferenceResult> {
  const lookup = await lookupCompanyContact(db, companyId, contactId)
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
