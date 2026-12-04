import { domainEventSchema, type DomainEvent } from './envelope'

export const eventDestinations = {
  COMPANY_CREATED: ['Deals'],
  COMPANY_UPDATED: ['Deals'],
  COMPANY_ARCHIVED: ['Deals', 'Activities'],
  DEAL_STAGE_CHANGED: ['Activities'],
} as const

export class UnsupportedSchemaVersionError extends Error {
  constructor() {
    super('Unsupported schema version')
    this.name = 'UnsupportedSchemaVersionError'
  }
}

export function parseEvent(input: unknown): DomainEvent {
  const schemaVersion = input && typeof input === 'object'
    ? (input as { schemaVersion?: unknown }).schemaVersion
    : undefined
  if (schemaVersion !== 1) throw new UnsupportedSchemaVersionError()
  return domainEventSchema.parse(input)
}

export function nextEntityVersion(current: number | null, incoming: number): number {
  if (current !== null && incoming < current) return current
  return incoming
}
