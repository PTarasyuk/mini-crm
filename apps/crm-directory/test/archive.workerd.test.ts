import { env } from 'cloudflare:workers'
import { parseEvent } from '@crm/contracts/events'
import { Hono } from 'hono'
import { expect, it } from 'vitest'
import { updateCompanyInput } from '../src/company-input'
import { createCompanyRoutes, type CompanyEnv } from '../src/company-routes'
import { archiveCompany, publishArchive, type ArchiveBody } from '../src/outbox/store'

const correlationId = '11111111-1111-4111-8111-111111111111'
const createdAt = '2026-01-01T00:00:00.000Z'

function routes() {
  return new Hono<CompanyEnv>().route('/api/directory/companies', createCompanyRoutes())
}

function archiveRequest(companyId: string) {
  return routes().request(
    `/api/directory/companies/${companyId}/archive`,
    { method: 'POST', headers: { 'x-correlation-id': correlationId } },
    { ...env, BETTER_AUTH_SECRET: '0123456789abcdef0123456789abcdef', BETTER_AUTH_URL: 'http://example.com' },
  )
}

async function insertCompany(id: string, name: string) {
  await env.DB.prepare(
    `insert into companies (id, name, tax_id, city, status, version, created_at, updated_at)
     values (?, ?, null, 'Kyiv', 'ACTIVE', 4, ?, ?)`,
  ).bind(id, name, createdAt, createdAt).run()
}

async function counts(companyId: string) {
  const events = await env.DB.prepare(
    'select count(*) as count from outbox_events where aggregate_id = ?',
  ).bind(companyId).first<{ count: number }>()
  const deliveries = await env.DB.prepare(
    `select count(*) as count from outbox_deliveries
     where event_id in (select event_id from outbox_events where aggregate_id = ?)`,
  ).bind(companyId).first<{ count: number }>()
  return { events: Number(events?.count ?? 0), deliveries: Number(deliveries?.count ?? 0) }
}

it('publishes the first archive and keeps the response when sending fails', async () => {
  const sent: unknown[] = []
  const event = { eventId: 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbb9' }
  await publishArchive({
    deals: { async send(body) { sent.push(body) } },
    activities: { async send(body) { sent.push(body) } },
  }, event)
  expect(sent).toEqual([event, event])
  await expect(publishArchive({
    deals: { async send() { throw new Error('queue unavailable') } },
    activities: { async send(body) { sent.push(body) } },
  }, event)).resolves.toBeUndefined()
})

it('rejects status on an ordinary company patch', () => {
  expect(updateCompanyInput.safeParse({ status: 'ARCHIVED' }).success).toBe(false)
})

it('returns 202 and two pending deliveries for the first archive', async () => {
  const companyId = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaa10'
  await insertCompany(companyId, 'First Archive')
  const response = await archiveRequest(companyId)
  expect(response.status).toBe(202)
  const body = await response.json() as ArchiveBody
  expect(body).toMatchObject({
    companyId,
    status: 'ARCHIVED',
    version: 5,
    delivery: 'PENDING',
  })
  expect(body.eventId).toMatch(/^[0-9a-f-]{36}$/i)
  expect(await counts(companyId)).toEqual({ events: 1, deliveries: 2 })
  const saved = await env.DB.prepare(
    `select event_id, event_type, schema_version, aggregate_type, aggregate_id,
            entity_version, occurred_at, correlation_id, payload
     from outbox_events where event_id = ?`,
  ).bind(body.eventId).first<{
    event_id: string
    event_type: string
    schema_version: number
    aggregate_type: string
    aggregate_id: string
    entity_version: number
    occurred_at: string
    correlation_id: string
    payload: string
  }>()
  expect(parseEvent({
    eventId: saved?.event_id,
    eventType: saved?.event_type,
    schemaVersion: saved?.schema_version,
    aggregateType: saved?.aggregate_type,
    aggregateId: saved?.aggregate_id,
    entityVersion: saved?.entity_version,
    occurredAt: saved?.occurred_at,
    correlationId: saved?.correlation_id,
    payload: JSON.parse(saved?.payload ?? '{}'),
  }).eventType).toBe('COMPANY_ARCHIVED')
  const deliveries = await env.DB.prepare(
    'select target_queue, status from outbox_deliveries where event_id = ? order by target_queue',
  ).bind(body.eventId).all<{ target_queue: string, status: string }>()
  expect(deliveries.results).toEqual([
    { target_queue: 'directory-events-activities-q', status: 'PENDING' },
    { target_queue: 'directory-events-deals-q', status: 'PENDING' },
  ])
})

it('returns 200 with the same event and no new rows', async () => {
  const companyId = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaa11'
  await insertCompany(companyId, 'Repeat Archive')
  const first = await archiveRequest(companyId)
  const second = await archiveRequest(companyId)
  expect(first.status).toBe(202)
  expect(second.status).toBe(200)
  expect(await second.json()).toEqual(await first.json() as ArchiveBody)
  expect(await counts(companyId)).toEqual({ events: 1, deliveries: 2 })
})

it('returns 404 when the company does not exist', async () => {
  const response = await archiveRequest('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaa12')
  expect(response.status).toBe(404)
  await expect(response.json()).resolves.toMatchObject({ code: 'NOT_FOUND', correlationId })
})

it('rolls the company, event, and both deliveries back when the second delivery fails', async () => {
  const companyId = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaa13'
  await insertCompany(companyId, 'Rollback Archive')
  await expect(archiveCompany(env.DB, companyId, correlationId, [
    'directory-events-deals-q',
    'directory-events-deals-q',
  ])).rejects.toThrow()
  const company = await env.DB.prepare(
    'select status, version from companies where id = ?',
  ).bind(companyId).first()
  expect(company).toEqual({ status: 'ACTIVE', version: 4 })
  expect(await counts(companyId)).toEqual({ events: 0, deliveries: 0 })
})

it('keeps one event and two deliveries when two archives run together', async () => {
  const companyId = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaa14'
  await insertCompany(companyId, 'Concurrent Archive')
  const [first, second] = await Promise.all([archiveRequest(companyId), archiveRequest(companyId)])
  expect([first.status, second.status].sort()).toEqual([200, 202])
  const [firstBody, secondBody] = await Promise.all([
    first.json() as Promise<ArchiveBody>,
    second.json() as Promise<ArchiveBody>,
  ])
  expect(firstBody).toEqual(secondBody)
  expect(await counts(companyId)).toEqual({ events: 1, deliveries: 2 })
})
