import { env } from 'cloudflare:workers'
import { parseEvent } from '@crm/contracts/events'
import { expect, it } from 'vitest'
import { createDealRecord, changeDealStageRecord } from '../src/deal-service'
import {
  archiveChunkBindCount,
  consumeCompanyArchive,
  handleCompanyMessage,
} from '../src/events/company-consumer'

const companyId = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa1'
const correlationId = 'cccccccc-cccc-4ccc-8ccc-ccccccccccc1'
const occurredAt = '2026-12-04T00:00:00.000Z'
const eventId = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbb1'
const activeLookup = { company: 'ACTIVE' as const, contact: 'OMITTED' as const }

function archiveEvent(version = 3) {
  return parseEvent({
    eventId,
    eventType: 'COMPANY_ARCHIVED',
    schemaVersion: 1,
    aggregateType: 'Company',
    aggregateId: companyId,
    entityVersion: version,
    occurredAt,
    correlationId,
    payload: {
      companyId,
      name: 'Cascade Co',
      taxId: null,
      city: 'Kyiv',
      status: 'ARCHIVED',
      entityVersion: version,
      createdAt: '2026-01-01T00:00:00.000Z',
      updatedAt: occurredAt,
    },
  })
}

function dealId(index: number) {
  return `00000000-0000-4000-8000-${String(index).padStart(12, '0')}`
}

async function insertDeal(id: string, stage: 'NEW' | 'WON') {
  await env.DB.prepare(
    `insert into deals (
       id, title, amount, currency, stage, company_id, version, updated_at
     ) values (?, 'Open deal', 100, 'USD', ?, ?, 1, ?)`,
  ).bind(id, stage, companyId, occurredAt).run()
}

async function stageCounts() {
  const rows = await env.DB.prepare(
    `select stage, count(*) as count from deals where company_id = ? group by stage`,
  ).bind(companyId).all<{ stage: string, count: number }>()
  return Object.fromEntries(rows.results.map(row => [row.stage, Number(row.count)]))
}

it('keeps a 20-deal chunk inside the pair bind budget', () => {
  expect(archiveChunkBindCount(20)).toBe(44)
  expect(archiveChunkBindCount(20)).toBeLessThanOrEqual(90)
})

it('closes 20 deals, rolls the next chunk back, then finishes on repeat', async () => {
  for (let index = 1; index <= 21; index += 1) await insertDeal(dealId(index), 'NEW')
  const wonId = dealId(22)
  await insertDeal(wonId, 'WON')
  const event = archiveEvent()

  const first = await consumeCompanyArchive(env.DB, event, { failChunk: 2 })
  expect(first).toBe('retry')
  expect(await stageCounts()).toEqual({ LOST: 20, NEW: 1, WON: 1 })
  const won = await env.DB.prepare(
    'select stage, version, close_reason from deals where id = ?',
  ).bind(wonId).first()
  expect(won).toEqual({ stage: 'WON', version: 1, close_reason: null })
  const midway = await env.DB.prepare(
    'select count(*) as count from outbox_events where instr(transition_key, ?) > 0',
  ).bind(eventId).first<{ count: number }>()
  expect(Number(midway?.count)).toBe(20)
  const processed = await env.DB.prepare(
    'select processed_event_id from company_projection where company_id = ?',
  ).bind(companyId).first<{ processed_event_id: string | null }>()
  expect(processed?.processed_event_id).toBeNull()

  const acks: string[] = []
  const second = await handleCompanyMessage(env.DB, {
    body: event,
    ack() { acks.push('ack') },
    retry() { acks.push('retry') },
  })
  expect(second).toBeUndefined()
  expect(acks).toEqual(['ack'])
  expect(await stageCounts()).toEqual({ LOST: 21, WON: 1 })
  const finished = await env.DB.prepare(
    'select count(*) as count from outbox_events where instr(transition_key, ?) > 0',
  ).bind(eventId).first<{ count: number }>()
  expect(Number(finished?.count)).toBe(21)
  const deliveries = await env.DB.prepare(
    `select count(*) as count from outbox_deliveries
     where target_queue = 'deals-events-activities-q'`,
  ).first<{ count: number }>()
  expect(Number(deliveries?.count)).toBe(21)
  const saved = await env.DB.prepare(
    `select event_id, event_type, schema_version, aggregate_type, aggregate_id,
            entity_version, occurred_at, correlation_id, payload
     from outbox_events where instr(transition_key, ?) > 0 limit 1`,
  ).bind(eventId).first<{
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
  }).eventType).toBe('DEAL_STAGE_CHANGED')

  const repeatAcks: string[] = []
  await handleCompanyMessage(env.DB, {
    body: event,
    ack() { repeatAcks.push('ack') },
    retry() { repeatAcks.push('retry') },
  })
  expect(repeatAcks).toEqual(['ack'])
  const afterRepeat = await env.DB.prepare(
    'select count(*) as count from outbox_events where instr(transition_key, ?) > 0',
  ).bind(eventId).first<{ count: number }>()
  expect(Number(afterRepeat?.count)).toBe(21)
})

it('includes a deal created before the projection and rejects one created after it', async () => {
  const earlyCompany = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa2'
  const early = await createDealRecord(env.DB, {
    title: 'Before projection',
    amount: 50,
    companyId: earlyCompany,
  })
  expect(early).toMatchObject({ stage: 'NEW', companyId: earlyCompany })
  const event = parseEvent({
    ...archiveEvent(),
    eventId: 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbb2',
    aggregateId: earlyCompany,
    payload: {
      ...archiveEvent().payload,
      companyId: earlyCompany,
    },
  })
  expect(await consumeCompanyArchive(env.DB, event)).toBe('ack')
  const closed = await env.DB.prepare('select stage from deals where company_id = ?').bind(earlyCompany).first<{ stage: string }>()
  expect(closed?.stage).toBe('LOST')
  const late = await createDealRecord(env.DB, {
    title: 'After projection',
    amount: 50,
    companyId: earlyCompany,
  })
  expect(late).toMatchObject({ status: 422, code: 'INVALID_REFERENCE' })
})

it('rejects reopening a deal after the archived projection commits', async () => {
  const company = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa3'
  const id = dealId(30)
  await env.DB.prepare(
    `insert into deals (id, title, amount, currency, stage, company_id, version, updated_at)
     values (?, 'Lost deal', 100, 'USD', 'LOST', ?, 2, ?)`,
  ).bind(id, company, occurredAt).run()
  await env.DB.prepare(
    `insert into company_projection (company_id, status, entity_version) values (?, 'ARCHIVED', 4)`,
  ).bind(company).run()
  const reopened = await changeDealStageRecord(env.DB, id, {
    stage: 'QUALIFICATION',
    reason: 'Try again',
  }, activeLookup)
  expect(reopened).toMatchObject({ status: 422, code: 'INVALID_REFERENCE' })
})

it('retries an unsupported schema version without writing', async () => {
  const stranger = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa9'
  const calls: string[] = []
  await handleCompanyMessage(env.DB, {
    body: {
      ...archiveEvent(),
      schemaVersion: 2,
      aggregateId: stranger,
      payload: { ...archiveEvent().payload, companyId: stranger },
    },
    ack() { calls.push('ack') },
    retry() { calls.push('retry') },
  })
  expect(calls).toEqual(['retry'])
  const rows = await env.DB.prepare(
    'select count(*) as count from company_projection where company_id = ?',
  ).bind(stranger).first<{ count: number }>()
  expect(Number(rows?.count)).toBe(0)
})
