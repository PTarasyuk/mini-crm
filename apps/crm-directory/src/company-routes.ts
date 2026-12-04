import { readCorrelationId } from '@crm/contracts/rpc'
import { Hono } from 'hono'
import type { Context } from 'hono'
import { z } from 'zod'
import { createCompanyInput, updateCompanyInput } from './company-input'
import { listCompanies } from './public-port'
import { createCompany, isTaxIdConflict, updateCompany } from './company-service'

export type CompanyEnv = {
  Bindings: {
    DB: D1Database
    BETTER_AUTH_SECRET: string
    BETTER_AUTH_URL: string
  }
}
type ErrorStatus = 400 | 404 | 409 | 503

function problem(
  c: Context<CompanyEnv>,
  status: ErrorStatus,
  code: string,
  message: string,
  fieldErrors?: Record<string, string[] | undefined>,
) {
  const payload = { code, message, correlationId: readCorrelationId(c.req.header('x-correlation-id')) }
  return c.json(fieldErrors && Object.keys(fieldErrors).length
    ? { ...payload, fieldErrors }
    : payload, status)
}

async function requestBody(c: Context<CompanyEnv>): Promise<unknown> {
  return c.req.json().catch(() => undefined)
}

export function createCompanyRoutes() {
  const routes = new Hono<CompanyEnv>()
  routes.get('/', async c => {
    try {
      return c.json(await listCompanies(c.env.DB), 200)
    } catch {
      return problem(c, 503, 'STORE_UNAVAILABLE', 'Company data is unavailable')
    }
  })
  routes.post('/', async c => {
    const input = createCompanyInput.safeParse(await requestBody(c))
    if (!input.success) {
      return problem(c, 400, 'INVALID_INPUT', 'Invalid company data',
        z.flattenError(input.error).fieldErrors)
    }
    try {
      return c.json(await createCompany(c.env.DB, input.data), 201)
    } catch (error) {
      if (isTaxIdConflict(error)) return problem(c, 409, 'DUPLICATE_TAX_ID', 'Tax ID already exists')
      return problem(c, 503, 'STORE_UNAVAILABLE', 'Company data is unavailable')
    }
  })
  routes.patch('/:companyId', async c => {
    const companyId = z.uuid().safeParse(c.req.param('companyId'))
    if (!companyId.success) {
      return problem(c, 400, 'INVALID_INPUT', 'Invalid company ID',
        { companyId: ['Expected a UUID'] })
    }
    const input = updateCompanyInput.safeParse(await requestBody(c))
    if (!input.success) {
      return problem(c, 400, 'INVALID_INPUT', 'Invalid company data',
        z.flattenError(input.error).fieldErrors)
    }
    try {
      const company = await updateCompany(c.env.DB, companyId.data, input.data)
      if (!company) return problem(c, 404, 'NOT_FOUND', 'Company not found')
      return c.json(company, 200)
    } catch (error) {
      if (isTaxIdConflict(error)) return problem(c, 409, 'DUPLICATE_TAX_ID', 'Tax ID already exists')
      return problem(c, 503, 'STORE_UNAVAILABLE', 'Company data is unavailable')
    }
  })
  return routes
}
