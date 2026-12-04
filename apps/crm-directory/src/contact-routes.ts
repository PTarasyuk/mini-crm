import { readCorrelationId } from '@crm/contracts/rpc'
import { Hono } from 'hono'
import type { Context } from 'hono'
import { z } from 'zod'
import type { CompanyEnv } from './company-routes'
import {
  createContact,
  isMissingCompany,
  isPrimaryConflict,
  listContacts,
  selectPrimaryContact,
} from './contact-service'

type ErrorStatus = 400 | 404 | 409 | 503

const optionalText = z.string().trim().nullable().optional()
const createContactInput = z.object({
  fullName: z.string().trim().min(1),
  phone: optionalText,
  email: optionalText,
  position: optionalText,
}).strict()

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

function companyId(c: Context<CompanyEnv>) {
  return z.uuid().safeParse(c.req.param('companyId'))
}

export function createContactRoutes() {
  const routes = new Hono<CompanyEnv>()
  routes.get('/', async c => {
    const parsed = companyId(c)
    if (!parsed.success) {
      return problem(c, 400, 'INVALID_INPUT', 'Invalid company ID',
        { companyId: ['Expected a UUID'] })
    }
    try {
      const contacts = await listContacts(c.env.DB, parsed.data)
      if (!contacts) return problem(c, 404, 'NOT_FOUND', 'Company not found')
      return c.json(contacts, 200)
    } catch {
      return problem(c, 503, 'STORE_UNAVAILABLE', 'Contact data is unavailable')
    }
  })
  routes.post('/', async c => {
    const parsed = companyId(c)
    if (!parsed.success) {
      return problem(c, 400, 'INVALID_INPUT', 'Invalid company ID',
        { companyId: ['Expected a UUID'] })
    }
    const input = createContactInput.safeParse(await c.req.json().catch(() => undefined))
    if (!input.success) {
      return problem(c, 400, 'INVALID_INPUT', 'Invalid contact data',
        z.flattenError(input.error).fieldErrors)
    }
    try {
      return c.json(await createContact(c.env.DB, parsed.data, input.data), 201)
    } catch (error) {
      if (isMissingCompany(error)) return problem(c, 404, 'NOT_FOUND', 'Company not found')
      return problem(c, 503, 'STORE_UNAVAILABLE', 'Contact data is unavailable')
    }
  })
  routes.patch('/:contactId/primary', async c => {
    const parsedCompanyId = companyId(c)
    if (!parsedCompanyId.success) {
      return problem(c, 400, 'INVALID_INPUT', 'Invalid company ID',
        { companyId: ['Expected a UUID'] })
    }
    const parsedContactId = z.uuid().safeParse(c.req.param('contactId'))
    if (!parsedContactId.success) {
      return problem(c, 400, 'INVALID_INPUT', 'Invalid contact ID',
        { contactId: ['Expected a UUID'] })
    }
    try {
      const contact = await selectPrimaryContact(
        c.env.DB,
        parsedCompanyId.data,
        parsedContactId.data,
      )
      if (!contact) return problem(c, 404, 'NOT_FOUND', 'Contact not found')
      return c.json(contact, 200)
    } catch (error) {
      if (isPrimaryConflict(error)) {
        return problem(c, 409, 'PRIMARY_CONFLICT', 'Company already has a primary contact')
      }
      return problem(c, 503, 'STORE_UNAVAILABLE', 'Contact data is unavailable')
    }
  })
  return routes
}
