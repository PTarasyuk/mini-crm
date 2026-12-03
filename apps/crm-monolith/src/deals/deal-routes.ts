import { Hono } from 'hono'
import type { Context } from 'hono'
import { z } from 'zod'
import type { CompanyEnv } from '../directory/company-routes'
import { changeDealStage, createDeal, isDealFailure, listDeals } from './deal-service'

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
  c: Context<CompanyEnv>,
  status: ErrorStatus,
  code: string,
  message: string,
  fieldErrors?: Record<string, string[] | undefined>,
) {
  const payload = { code, message, correlationId: crypto.randomUUID() }
  return c.json(fieldErrors && Object.keys(fieldErrors).length
    ? { ...payload, fieldErrors }
    : payload, status)
}

export function createDealRoutes() {
  const routes = new Hono<CompanyEnv>()
  routes.get('/', async c => {
    try {
      return c.json(await listDeals(c.env.DB), 200)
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
      const deal = await createDeal(c.env.DB, input.data)
      if (isDealFailure(deal)) return problem(c, deal.status, deal.code, deal.message)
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
      const deal = await changeDealStage(c.env.DB, dealId.data, input.data)
      if (isDealFailure(deal)) return problem(c, deal.status, deal.code, deal.message)
      return c.json(deal, 200)
    } catch {
      return problem(c, 503, 'STORE_UNAVAILABLE', 'Deal data is unavailable')
    }
  })
  return routes
}
