import { nextEntityVersion } from '@crm/contracts/events'

type ProjectionRow = {
  status: 'ACTIVE' | 'ARCHIVED'
  entity_version: number
  processed_event_id: string | null
}

export async function readCompanyProjection(db: D1Database, companyId: string) {
  return db.prepare(
    `select status, entity_version, processed_event_id
     from company_projection where company_id = ?`,
  ).bind(companyId).first<ProjectionRow>()
}

export async function upsertCompanyProjection(
  db: D1Database,
  companyId: string,
  status: 'ACTIVE' | 'ARCHIVED',
  entityVersion: number,
) {
  const current = await readCompanyProjection(db, companyId)
  const stored = nextEntityVersion(current?.entity_version ?? null, entityVersion)
  if (current && stored === current.entity_version && entityVersion < current.entity_version) return current
  await db.prepare(
    `insert into company_projection (company_id, status, entity_version)
     values (?, ?, ?)
     on conflict(company_id) do update set
       status = excluded.status,
       entity_version = excluded.entity_version,
       processed_event_id = case
         when excluded.entity_version > company_projection.entity_version then null
         else company_projection.processed_event_id
       end
     where excluded.entity_version >= company_projection.entity_version`,
  ).bind(companyId, status, entityVersion).run()
  return readCompanyProjection(db, companyId)
}
