import { env } from 'cloudflare:workers'
import { parseEvent } from '@crm/contracts/events'
import { expect, it } from 'vitest'
import { handleAuditMessage, recordCompanyAudit } from '../src/events/audit-consumer'

const companyId = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaa21'
const eventId = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbb21'
const occurredAt = '2026-12-04T00:00:00.000Z'

function archiveEvent(id = eventId, company = companyId) {
  return parseEvent({
    eventId: id,
    eventType: 'COMPANY_ARCHIVED',
    schemaVersion: 1,
    aggregateType: 'Company',
    aggregateId: company,
    entityVersion: 2,
    occurredAt,
    correlationId: 'cccccccc-cccc-4ccc-8ccc-ccccccccccc1',
    payload: {
      companyId: company,
      name: 'Audit Co',
      taxId: null,
      city: null,
      status: 'ARCHIVED',
      entityVersion: 2,
      createdAt: '2026-01-01T00:00:00.000Z',
      updatedAt: occurredAt,
    },
  })
}

async function counts(id: string) {
  const system = await env.DB.prepare(
    `select count(*) as count from activities where event_id = ? and type = 'SYSTEM'`,
  ).bind(id).first<{ count: number }>()
  const markers = await env.DB.prepare(
    'select count(*) as count from processed_events where event_id = ?',
  ).bind(id).first<{ count: number }>()
  return { system: Number(system?.count ?? 0), markers: Number(markers?.count ?? 0) }
}

it('writes one SYSTEM record and acks only after the marker commits', async () => {
  const calls: string[] = []
  await handleAuditMessage(env.DB, {
    body: archiveEvent(),
    ack() { calls.push('ack') },
    retry() { calls.push('retry') },
  })
  expect(calls).toEqual(['ack'])
  expect(await counts(eventId)).toEqual({ system: 1, markers: 1 })
  const callsAgain: string[] = []
  await handleAuditMessage(env.DB, {
    body: archiveEvent(),
    ack() { callsAgain.push('ack') },
    retry() { callsAgain.push('retry') },
  })
  expect(callsAgain).toEqual(['ack'])
  expect(await counts(eventId)).toEqual({ system: 1, markers: 1 })
})

it('retries when the marker write rolls the audit batch back', async () => {
  const id = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbb22'
  const calls: string[] = []
  await handleAuditMessage(env.DB, {
    body: archiveEvent(id, 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaa22'),
    ack() { calls.push('ack') },
    retry() { calls.push('retry') },
  }, { failMarker: true })
  expect(calls).toEqual(['retry'])
  expect(await counts(id)).toEqual({ system: 0, markers: 0 })
})

it('keeps one SYSTEM record when two deliveries arrive together', async () => {
  const id = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbb23'
  const company = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaa23'
  const event = archiveEvent(id, company)
  await Promise.allSettled([
    recordCompanyAudit(env.DB, event),
    recordCompanyAudit(env.DB, event),
  ])
  expect(await counts(id)).toEqual({ system: 1, markers: 1 })
})

it('retries an unsupported schema version without a SYSTEM record', async () => {
  const calls: string[] = []
  await handleAuditMessage(env.DB, {
    body: { ...archiveEvent('bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbb24'), schemaVersion: 2 },
    ack() { calls.push('ack') },
    retry() { calls.push('retry') },
  })
  expect(calls).toEqual(['retry'])
  expect(await counts('bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbb24')).toEqual({ system: 0, markers: 0 })
})
