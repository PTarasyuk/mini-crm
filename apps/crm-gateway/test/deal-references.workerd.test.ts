import { env } from 'cloudflare:workers'
import { expect, it } from 'vitest'
import { checkDealReferences } from '../../crm-deals/src/deal-references'

const { DIRECTORY_DB: DB } = env as typeof env & { DIRECTORY_DB: D1Database }

async function insertCompany(status: 'ACTIVE' | 'ARCHIVED') {
  const id = crypto.randomUUID()
  const now = new Date().toISOString()
  await DB.prepare(
    `INSERT INTO companies (id, name, status, version, created_at, updated_at)
     VALUES (?, ?, ?, 1, ?, ?)`,
  ).bind(id, `Reference ${status}`, status, now, now).run()
  return id
}

async function insertContact(companyId: string) {
  const id = crypto.randomUUID()
  await DB.prepare(
    `INSERT INTO contacts (id, company_id, full_name, is_primary)
     VALUES (?, ?, ?, 0)`,
  ).bind(id, companyId, 'Reference Contact').run()
  return id
}

it('maps an absent or archived company and a foreign contact to 422', async () => {
  const activeId = await insertCompany('ACTIVE')
  const otherId = await insertCompany('ACTIVE')
  const archivedId = await insertCompany('ARCHIVED')
  const contactId = await insertContact(activeId)
  const absentCompany = '00000000-0000-4000-8000-000000000101'
  const absentContact = '00000000-0000-4000-8000-000000000102'

  expect(await checkDealReferences(DB, activeId, null)).toEqual({ ok: true })
  expect(await checkDealReferences(DB, activeId, contactId)).toEqual({ ok: true })
  expect(await checkDealReferences(DB, absentCompany, null)).toEqual({
    ok: false,
    status: 422,
    code: 'INVALID_REFERENCE',
    message: 'Company is not active',
  })
  expect(await checkDealReferences(DB, archivedId, null)).toEqual({
    ok: false,
    status: 422,
    code: 'INVALID_REFERENCE',
    message: 'Company is archived',
  })
  expect(await checkDealReferences(DB, otherId, contactId)).toEqual({
    ok: false,
    status: 422,
    code: 'INVALID_REFERENCE',
    message: 'Contact does not belong to the company',
  })
  expect(await checkDealReferences(DB, activeId, absentContact)).toEqual({
    ok: false,
    status: 422,
    code: 'INVALID_REFERENCE',
    message: 'Contact does not belong to the company',
  })
})
