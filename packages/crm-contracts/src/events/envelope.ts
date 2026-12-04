import { z } from 'zod'

const uuid = z.uuid({ version: 'v4' })
const utcTimestamp = z.iso.datetime()
const dealStage = z.enum(['NEW', 'QUALIFICATION', 'PROPOSAL', 'WON', 'LOST'])

export const companySnapshotSchema = z.object({
  companyId: uuid,
  name: z.string().min(1),
  taxId: z.string().nullable(),
  city: z.string().nullable(),
  status: z.enum(['ACTIVE', 'ARCHIVED']),
  entityVersion: z.number().int().positive(),
  createdAt: utcTimestamp,
  updatedAt: utcTimestamp,
}).strict()

export const dealSnapshotSchema = z.object({
  dealId: uuid,
  title: z.string().min(1),
  companyId: uuid,
  contactId: uuid.nullable(),
  amount: z.number().int(),
  currency: z.string().min(1),
  stage: dealStage,
  closeReason: z.string().nullable(),
  closedByEventId: uuid.nullable(),
  closedFromStage: dealStage.nullable(),
  entityVersion: z.number().int().positive(),
  updatedAt: utcTimestamp,
}).strict()

const stageChangePayloadSchema = z.object({
  dealId: uuid,
  title: z.string().min(1),
  companyId: uuid,
  contactId: uuid.nullable(),
  amount: z.number().int(),
  currency: z.string().min(1),
  stage: dealStage,
  closeReason: z.string().nullable(),
  closedByEventId: uuid.nullable(),
  closedFromStage: dealStage.nullable(),
  entityVersion: z.number().int().positive(),
  updatedAt: utcTimestamp,
  oldStage: dealStage,
  newStage: dealStage,
  reason: z.string(),
}).strict()

const companyEventSchema = z.object({
  eventId: uuid,
  eventType: z.enum(['COMPANY_CREATED', 'COMPANY_UPDATED', 'COMPANY_ARCHIVED']),
  schemaVersion: z.literal(1),
  aggregateType: z.literal('Company'),
  aggregateId: uuid,
  entityVersion: z.number().int().positive(),
  occurredAt: utcTimestamp,
  correlationId: uuid,
  payload: companySnapshotSchema,
}).strict().refine(event =>
  event.aggregateId === event.payload.companyId
  && event.entityVersion === event.payload.entityVersion)

const dealEventSchema = z.object({
  eventId: uuid,
  eventType: z.literal('DEAL_STAGE_CHANGED'),
  schemaVersion: z.literal(1),
  aggregateType: z.literal('Deal'),
  aggregateId: uuid,
  entityVersion: z.number().int().positive(),
  occurredAt: utcTimestamp,
  correlationId: uuid,
  payload: stageChangePayloadSchema,
}).strict().refine(event =>
  event.aggregateId === event.payload.dealId
  && event.entityVersion === event.payload.entityVersion
  && event.payload.stage === event.payload.newStage)

export const domainEventSchema = z.union([companyEventSchema, dealEventSchema])

export type CompanySnapshot = z.infer<typeof companySnapshotSchema>
export type DealSnapshot = z.infer<typeof dealSnapshotSchema>
export type DomainEvent = z.infer<typeof domainEventSchema>
