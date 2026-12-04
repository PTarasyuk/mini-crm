import { env, exports } from 'cloudflare:workers'
import { Hono } from 'hono'
import { expect, it } from 'vitest'
import { createContactRoutes } from '../../crm-directory/src/contact-routes'
import type { CompanyEnv } from '../../crm-directory/src/company-routes'
import { adminCookie } from './admin-session'

const companies = 'http://example.com/api/directory/companies'
const { DIRECTORY_DB: DB } = env as typeof env & { DIRECTORY_DB: D1Database }

type Contact = {
  id: string
  companyId: string
  fullName: string
  phone: string | null
  email: string | null
  position: string | null
  isPrimary: boolean
}

async function send(method: string, path: string, data?: unknown) {
  return exports.default.fetch(path, {
    method,
    headers: {
      'content-type': 'application/json',
      origin: 'http://example.com',
      cookie: await adminCookie(),
    },
    body: data === undefined ? undefined : JSON.stringify(data),
  })
}

async function createCompany(name: string) {
  const response = await send('POST', companies, { name })
  expect(response.status).toBe(201)
  return response.json() as Promise<{ id: string }>
}

function contactsPath(companyId: string) {
  return `${companies}/${companyId}/contacts`
}

it('creates, lists, and selects one primary contact', async () => {
  const company = await createCompany('Contact North')
  const path = contactsPath(company.id)
  const created = await send('POST', path, {
    fullName: ' Ada North ',
    phone: ' ',
    email: 'ada@example.com',
    position: 'Owner',
  })
  expect(created.status).toBe(201)
  const contact = await created.json() as Contact
  expect(contact).toEqual({
    id: expect.any(String),
    companyId: company.id,
    fullName: 'Ada North',
    phone: null,
    email: 'ada@example.com',
    position: 'Owner',
    isPrimary: false,
  })
  const second = await send('POST', path, { fullName: 'Bea North' })
  expect(second.status).toBe(201)
  const other = await second.json() as Contact
  const selected = await send('PATCH', `${path}/${contact.id}/primary`)
  expect(selected.status).toBe(200)
  expect(await selected.json()).toMatchObject({ id: contact.id, isPrimary: true })
  const replaced = await send('PATCH', `${path}/${other.id}/primary`)
  expect(replaced.status).toBe(200)
  const listed = await send('GET', path)
  expect(listed.status).toBe(200)
  expect(await listed.json()).toEqual([
    expect.objectContaining({ id: contact.id, isPrimary: false }),
    expect.objectContaining({ id: other.id, isPrimary: true }),
  ])
})

it('rejects invalid contact input and an unknown company', async () => {
  const company = await createCompany('Contact Validation')
  const invalid = await send('POST', contactsPath(company.id), { fullName: ' ' })
  expect(invalid.status).toBe(400)
  expect(await invalid.json()).toMatchObject({
    code: 'INVALID_INPUT',
    correlationId: expect.any(String),
    fieldErrors: { fullName: expect.arrayContaining([expect.any(String)]) },
  })
  const missingCompany = '00000000-0000-4000-8000-000000000099'
  const orphan = await send('POST', contactsPath(missingCompany), { fullName: 'Orphan' })
  expect(orphan.status).toBe(404)
  expect(await orphan.json()).toMatchObject({ code: 'NOT_FOUND' })
  const malformed = await send('GET', contactsPath('invalid-id'))
  expect(malformed.status).toBe(400)
  expect(await malformed.json()).toMatchObject({
    fieldErrors: { companyId: ['Expected a UUID'] },
  })
})

it('keeps the current primary when the contact belongs to another company', async () => {
  const first = await createCompany('Contact East')
  const second = await createCompany('Contact West')
  const primary = await send('POST', contactsPath(first.id), { fullName: 'Primary East' })
  const foreign = await send('POST', contactsPath(second.id), { fullName: 'Foreign West' })
  const primaryContact = await primary.json() as Contact
  const foreignContact = await foreign.json() as Contact
  expect((await send('PATCH', `${contactsPath(first.id)}/${primaryContact.id}/primary`)).status).toBe(200)
  const rejected = await send('PATCH', `${contactsPath(first.id)}/${foreignContact.id}/primary`)
  expect(rejected.status).toBe(404)
  expect(await rejected.json()).toMatchObject({
    code: 'NOT_FOUND',
    message: 'Contact not found',
    correlationId: expect.any(String),
  })
  const missing = await send(
    'PATCH',
    `${contactsPath(first.id)}/00000000-0000-4000-8000-000000000077/primary`,
  )
  expect(missing.status).toBe(404)
  const stored = await DB.prepare(
    'SELECT id, is_primary AS isPrimary FROM contacts WHERE company_id = ? ORDER BY full_name',
  ).bind(first.id).all<{ id: string; isPrimary: number }>()
  expect(stored.results).toEqual([{ id: primaryContact.id, isPrimary: 1 }])
})

it('leaves one primary when two selections run together', async () => {
  const company = await createCompany('Contact Race')
  const path = contactsPath(company.id)
  const first = await (await send('POST', path, { fullName: 'Race One' })).json() as Contact
  const second = await (await send('POST', path, { fullName: 'Race Two' })).json() as Contact
  const replies = await Promise.all([
    send('PATCH', `${path}/${first.id}/primary`),
    send('PATCH', `${path}/${second.id}/primary`),
  ])
  for (const response of replies) {
    expect([200, 409]).toContain(response.status)
    const body = await response.json() as { code?: string; isPrimary?: boolean; correlationId?: string }
    if (response.status === 409) {
      expect(body).toMatchObject({
        code: 'PRIMARY_CONFLICT',
        message: 'Company already has a primary contact',
        correlationId: expect.any(String),
      })
    } else {
      expect(body.isPrimary).toBe(true)
    }
  }
  const saved = await DB.prepare(
    'SELECT count(*) AS total FROM contacts WHERE company_id = ? AND is_primary = 1',
  ).bind(company.id).first<{ total: number }>()
  expect(saved?.total).toBe(1)
})

it('returns the primary conflict envelope', async () => {
  const companyId = crypto.randomUUID()
  const contactId = crypto.randomUUID()
  const statement = {
    bind() {
      return this
    },
    raw: async () => [[contactId]],
  }
  const conflicting = {
    prepare() {
      return statement
    },
    batch: async () => {
      throw new Error('UNIQUE constraint failed: contacts.company_id')
    },
  } as unknown as D1Database
  const app = new Hono<CompanyEnv>()
  app.route('/companies/:companyId/contacts', createContactRoutes())
  const response = await app.fetch(
    new Request(`http://example.com/companies/${companyId}/contacts/${contactId}/primary`, {
      method: 'PATCH',
    }),
    { DB: conflicting },
  )
  expect(response.status).toBe(409)
  expect(await response.json()).toMatchObject({
    code: 'PRIMARY_CONFLICT',
    message: 'Company already has a primary contact',
    correlationId: expect.any(String),
  })
})
