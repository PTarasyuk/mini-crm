export {
  companySnapshotSchema,
  dealSnapshotSchema,
  domainEventSchema,
  type CompanySnapshot,
  type DealSnapshot,
  type DomainEvent,
} from './envelope'
export {
  eventDestinations,
  nextEntityVersion,
  parseEvent,
  UnsupportedSchemaVersionError,
} from './registry'
