import { Hono } from 'hono'
import type { Context } from 'hono'
import { z } from 'zod'
import { lookupFromResolved, referenceFromLookup } from '../../../crm-deals/src/deal-references'
import { isDealFailure, type DealRecord } from '../../../crm-deals/src/deal-service'
import type { GatewayAppEnv } from '../gateway-env'

type ErrorStatus = 400 | 404 | 409 | 422 | 503

const stage = z.enum(['NEW', 'QUALIFICATION', 'PROPOSAL', 'WON', 'LOST'])
const createDealInput = z.object({
  title: z.string().trim().min(1),
  amount: z.number().int().min(0),
  currency: z.string().trim().regex(/^[A-Za-z]{3}$/).optional(),
  companyId: z.uuid(),
  contactId: z.uuid().nullable().optional(),
}).strict()
const changeStageInput = z.object({
  stage,
  amount: z.number().int().min(0).optional(),
  reason: z.string().optional(),
}).strict()

function problem(
  c: Context<GatewayAppEnv>,
  status: ErrorStatus,
  code: string,
  message: string,
  fieldErrors?: Record<string, string[] | undefined>,
) {
  const payload = { code, message, correlationId: c.get('correlationId') ?? crypto.randomUUID() }
  return c.json(fieldErrors && Object.keys(fieldErrors).length
    ? { ...payload, fieldErrors }
    : payload, status)
}

async function withNextStep(c: Context<GatewayAppEnv>, rows: DealRecord[]) {
  const needing = new Set(await c.env.ACTIVITIES_RPC.getCompaniesWithoutNextStep(
    rows.map(row => row.companyId),
    c.get('correlationId'),
  ))
  return rows.map(row => ({ ...row, needsNextStep: needing.has(row.companyId) }))
}

async function resolveReference(
  c: Context<GatewayAppEnv>,
  companyId: string,
  contactId: string | null,
) {
  const resolved = await c.env.DIRECTORY_RPC.resolveEntities({
    companyIds: [companyId],
    contactIds: contactId ? [contactId] : [],
    correlationId: c.get('correlationId'),
  })
  return referenceFromLookup(lookupFromResolved(companyId, contactId, resolved))
}

export function createDealRoutes() {
  const routes = new Hono<GatewayAppEnv>()
  routes.get('/', async c => {
    try {
      return c.json(await withNextStep(c, await c.env.DEALS_RPC.listRecords()), 200)
    } catch {
      return problem(c, 503, 'STORE_UNAVAILABLE', 'Deal data is unavailable')
    }
  })
  routes.post('/', async c => {
    const input = createDealInput.safeParse(await c.req.json().catch(() => undefined))
    if (!input.success) {
      return problem(c, 400, 'INVALID_INPUT', 'Invalid deal data',
        z.flattenError(input.error).fieldErrors)
    }
    try {
      const contactId = input.data.contactId ?? null
      const reference = await resolveReference(c, input.data.companyId, contactId)
      if (!reference.ok) return problem(c, reference.status, reference.code, reference.message)
      const created = await c.env.DEALS_RPC.createRecord(input.data)
      if (isDealFailure(created)) return problem(c, created.status, created.code, created.message)
      const [deal] = await withNextStep(c, [created])
      if (!deal) throw new Error('Deal insert returned no row')
      return c.json(deal, 201)
    } catch {
      return problem(c, 503, 'STORE_UNAVAILABLE', 'Deal data is unavailable')
    }
  })
  routes.post('/:dealId/stage', async c => {
    const dealId = z.uuid().safeParse(c.req.param('dealId'))
    if (!dealId.success) {
      return problem(c, 400, 'INVALID_INPUT', 'Invalid deal ID',
        { dealId: ['Expected a UUID'] })
    }
    const input = changeStageInput.safeParse(await c.req.json().catch(() => undefined))
    if (!input.success) {
      return problem(c, 400, 'INVALID_INPUT', 'Invalid stage change',
        z.flattenError(input.error).fieldErrors)
    }
    try {
      const current = await c.env.DEALS_RPC.getRecord(dealId.data)
      if (!current) return problem(c, 404, 'NOT_FOUND', 'Deal not found')
      const lookup = lookupFromResolved(current.companyId, current.contactId, await c.env.DIRECTORY_RPC.resolveEntities({
        companyIds: [current.companyId],
        contactIds: current.contactId ? [current.contactId] : [],
        correlationId: c.get('correlationId'),
      }))
      const deal = await c.env.DEALS_RPC.changeStage(dealId.data, input.data, lookup)
      if (isDealFailure(deal)) return problem(c, deal.status, deal.code, deal.message)
      const [response] = await withNextStep(c, [deal])
      if (!response) throw new Error('Deal update returned no row')
      return c.json(response, 200)
    } catch {
      return problem(c, 503, 'STORE_UNAVAILABLE', 'Deal data is unavailable')
    }
  })
  return routes
}
