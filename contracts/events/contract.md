# Domain Event Contracts v1

Envelope: eventId, eventType, schemaVersion, aggregateType, aggregateId,
entityVersion, occurredAt, correlationId, payload.

| Event | Producer | Destinations |
| --- | --- | --- |
| COMPANY_CREATED, COMPANY_UPDATED | Directory | Deals |
| COMPANY_ARCHIVED | Directory | Deals, Activities |
| DEAL_STAGE_CHANGED | Deals | Activities |

Use UUIDv4 event IDs and UTC timestamps. Persist the complete snapshot.
The stage event also contains oldStage, newStage, and reason.
Commit domain data and outbox together. Acknowledge only after consumption commits.
Validate the version and route unsupported messages to the configured DLQ.
