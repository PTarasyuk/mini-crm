export const MAX_BOUND_PARAMETERS = 90

const uuidV4 = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i

export type CompanyStatus = 'ACTIVE' | 'ARCHIVED'

export type ResolvedCompany = {
  status: CompanyStatus
  version: number
}

export type ResolvedContact = {
  companyId: string
}

export type ResolveEntitiesQuery = {
  companyIds: readonly string[]
  contactIds: readonly string[]
  correlationId: string
}

export type ResolveEntitiesResult = {
  companies: Record<string, ResolvedCompany>
  contacts: Record<string, ResolvedContact>
}

export type PingResult = { ok: true }

export function readCorrelationId(header: string | null | undefined) {
  return header && uuidV4.test(header) ? header : crypto.randomUUID()
}

export function bindGroups(ids: readonly string[], extraBinds = 0) {
  const size = MAX_BOUND_PARAMETERS - extraBinds
  if (size < 1) throw new Error('A query exceeds the 90 bound-parameter limit')
  const unique = [...new Set(ids)]
  const groups: string[][] = []
  for (let index = 0; index < unique.length; index += size) {
    groups.push(unique.slice(index, index + size))
  }
  return groups
}

export async function pingDatabase(db: D1Database): Promise<PingResult> {
  await db.prepare('SELECT 1').first()
  return { ok: true }
}
