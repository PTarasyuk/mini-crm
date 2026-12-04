import { describe, expect, it } from 'vitest'
import {
  eventDestinations,
  nextEntityVersion,
  parseEvent,
  UnsupportedSchemaVersionError,
  type DomainEvent,
} from '../src/events/index'

const occurredAt = '2026-12-04T00:00:00.000Z'
const correlationId = 'cccccccc-cccc-4ccc-8ccc-ccccccccccc1'
const companyId = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa1'
const dealId = 'dddddddd-dddd-4ddd-8ddd-ddddddddddd1'

const companyPayload = {
  companyId,
  name: 'Northwind',
  taxId: 'NW-1',
  city: 'Kyiv',
  status: 'ACTIVE' as const,
  entityVersion: 2,
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: occurredAt,
}

function companyEvent(eventType: 'COMPANY_CREATED' | 'COMPANY_UPDATED' | 'COMPANY_ARCHIVED', eventId: string): DomainEvent {
  return {
    eventId,
    eventType,
    schemaVersion: 1,
    aggregateType: 'Company',
    aggregateId: companyId,
    entityVersion: companyPayload.entityVersion,
    occurredAt,
    correlationId,
    payload: {
      ...companyPayload,
      status: eventType === 'COMPANY_ARCHIVED' ? 'ARCHIVED' : 'ACTIVE',
    },
  }
}

const fixtures = {
  COMPANY_CREATED: companyEvent('COMPANY_CREATED', 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbb1'),
  COMPANY_UPDATED: companyEvent('COMPANY_UPDATED', 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbb2'),
  COMPANY_ARCHIVED: companyEvent('COMPANY_ARCHIVED', 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbb3'),
  DEAL_STAGE_CHANGED: {
    eventId: 'eeeeeeee-eeee-4eee-8eee-eeeeeeeeeee1',
    eventType: 'DEAL_STAGE_CHANGED' as const,
    schemaVersion: 1 as const,
    aggregateType: 'Deal' as const,
    aggregateId: dealId,
    entityVersion: 4,
    occurredAt,
    correlationId,
    payload: {
      dealId,
      title: 'Renewal',
      companyId,
      contactId: null,
      amount: 120000,
      currency: 'USD',
      stage: 'QUALIFICATION' as const,
      closeReason: null,
      closedByEventId: null,
      closedFromStage: null,
      entityVersion: 4,
      updatedAt: occurredAt,
      oldStage: 'NEW' as const,
      newStage: 'QUALIFICATION' as const,
      reason: 'Budget confirmed',
    },
  },
}

describe('event contract v1', () => {
  it.each(Object.values(fixtures))('accepts the canonical $eventType fixture', (fixture) => {
    expect(parseEvent(fixture)).toEqual(fixture)
    expect(eventDestinations[fixture.eventType].length).toBeGreaterThan(0)
  })

  it('rejects an unsupported schema version before storage', () => {
    const stored: DomainEvent[] = []
    expect(() => {
      const event = parseEvent({ ...fixtures.COMPANY_CREATED, schemaVersion: 2 })
      stored.push(event)
    }).toThrow(UnsupportedSchemaVersionError)
    expect(stored).toEqual([])
  })

  it('keeps the newer entity version when an older snapshot arrives', () => {
    let current: number | null = null
    current = nextEntityVersion(current, 3)
    current = nextEntityVersion(current, 2)
    current = nextEntityVersion(current, 3)
    expect(current).toBe(3)
  })
})
