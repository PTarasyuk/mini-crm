import { env, exports } from 'cloudflare:workers'
import { expect, it } from 'vitest'
import { createCompanyRoutes } from '../../crm-directory/src/company-routes'
import { adminCookie } from './admin-session'

const base = 'http://example.com/api/directory/companies'
const origin = 'http://example.com'
const { DIRECTORY_DB: DB } = env as typeof env & { DIRECTORY_DB: D1Database }

async function send(method: string, data: unknown, path = base) {
  return exports.default.fetch(path, {
    method,
    headers: {
      'content-type': 'application/json',
      origin,
      cookie: await adminCookie(),
    },
    body: JSON.stringify(data),
  })
}

it('creates, updates, and lists a company', async () => {
  const created = await send('POST', { name: 'Demo North', taxId: ' de-1 ' })
  expect(created.status).toBe(201)
  const company = await created.json() as { id: string; taxId: string }
  expect(company.taxId).toBe('DE-1')
  const updated = await send('PATCH', { name: 'Demo East' }, base + '/' + company.id)
  expect(updated.status).toBe(200)
  expect(await updated.json()).toMatchObject({ name: 'Demo East', version: 2 })
  const listed = await exports.default.fetch(base, {
    headers: { origin, cookie: await adminCookie() },
  })
  expect(await listed.json()).toEqual(expect.arrayContaining([
    expect.objectContaining({ id: company.id, name: 'Demo East' }),
  ]))
})

it('rejects missing input and unknown companies', async () => {
  const invalid = await send('POST', { name: ' ' })
  expect(invalid.status).toBe(400)
  expect(await invalid.json()).toMatchObject({
    code: 'INVALID_INPUT',
    correlationId: expect.any(String),
    fieldErrors: { name: expect.arrayContaining([expect.any(String)]) },
  })
  const malformed = await send('PATCH', { name: 'Unlisted' }, base + '/invalid-id')
  expect(malformed.status).toBe(400)
  expect(await malformed.json()).toMatchObject({
    fieldErrors: { companyId: ['Expected a UUID'] },
  })
  const path = base + '/00000000-0000-4000-8000-000000000001'
  expect((await send('PATCH', { name: 'Unlisted' }, path)).status).toBe(404)
})

it('keeps one winner for concurrent normalized tax IDs', async () => {
  const replies = await Promise.all([
    send('POST', { name: 'Demo One', taxId: ' same-2 ' }),
    send('POST', { name: 'Demo Two', taxId: 'SAME-2' }),
  ])
  expect(replies.map(response => response.status).sort()).toEqual([201, 409])
  const saved = await DB.prepare('SELECT count(*) AS total FROM companies WHERE tax_id = ?')
    .bind('SAME-2').first<{ total: number }>()
  expect(saved?.total).toBe(1)
})

it('stores omitted and blank tax IDs as NULL', async () => {
  const first = await send('POST', { name: 'Demo Without Tax ID' })
  const second = await send('POST', { name: 'Demo Blank Tax ID', taxId: ' ' })
  expect([first.status, second.status]).toEqual([201, 201])
  const a = await first.json() as { id: string; taxId: string | null }
  const b = await second.json() as { id: string; taxId: string | null }
  expect(a.id).not.toBe(b.id)
  expect([a.taxId, b.taxId]).toEqual([null, null])
  const saved = await DB.prepare(
    'SELECT count(*) AS total FROM companies WHERE id IN (?, ?) AND tax_id IS NULL',
  ).bind(a.id, b.id).first<{ total: number }>()
  expect(saved?.total).toBe(2)
})

it('returns the contract envelope when D1 is unavailable', async () => {
  const unavailable = {
    prepare() {
      throw new Error('Simulated D1 unavailability')
    },
  } as unknown as D1Database
  const response = await createCompanyRoutes().fetch(
    new Request('http://example.com/'),
    { DB: unavailable },
  )
  expect(response.status).toBe(503)
  expect(await response.json()).toMatchObject({
    code: 'STORE_UNAVAILABLE',
    message: 'Company data is unavailable',
    correlationId: expect.any(String),
  })
})
