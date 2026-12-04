import { WorkerEntrypoint } from 'cloudflare:workers'
import { inArray } from 'drizzle-orm'
import { drizzle } from 'drizzle-orm/d1'
import { Hono } from 'hono'
import {
  bindGroups,
  pingDatabase,
  type ResolveEntitiesQuery,
  type ResolveEntitiesResult,
} from '@crm/contracts/rpc'
import { createCompanyRoutes, type CompanyEnv } from './company-routes'
import { createContactRoutes } from './contact-routes'
import { companies, contacts } from './schema'

const app = new Hono<CompanyEnv>()
app.route('/api/directory/companies', createCompanyRoutes())
app.route('/api/directory/companies/:companyId/contacts', createContactRoutes())

export async function resolveEntities(
  db: D1Database,
  query: ResolveEntitiesQuery,
): Promise<ResolveEntitiesResult> {
  const companyGroups = bindGroups(query.companyIds)
  const contactGroups = bindGroups(query.contactIds)
  const result: ResolveEntitiesResult = { companies: {}, contacts: {} }
  if (companyGroups.length === 0 && contactGroups.length === 0) return result
  const database = drizzle(db)
  for (const group of companyGroups) {
    const rows = await database.select({
      id: companies.id,
      status: companies.status,
      version: companies.version,
    }).from(companies).where(inArray(companies.id, group))
    for (const row of rows) {
      result.companies[row.id] = { status: row.status, version: row.version }
    }
  }
  for (const group of contactGroups) {
    const rows = await database.select({
      id: contacts.id,
      companyId: contacts.companyId,
    }).from(contacts).where(inArray(contacts.id, group))
    for (const row of rows) result.contacts[row.id] = { companyId: row.companyId }
  }
  return result
}

export class DirectoryRpc extends WorkerEntrypoint<CompanyEnv['Bindings']> {
  async dispatch(request: Request): Promise<Response> {
    return app.fetch(request, this.env, this.ctx)
  }

  async resolveEntities(query: ResolveEntitiesQuery): Promise<ResolveEntitiesResult> {
    if (!query.correlationId) throw new Error('Correlation ID is required')
    return resolveEntities(this.env.DB, query)
  }

  async ping(correlationId: string): Promise<{ ok: true }> {
    if (!correlationId) throw new Error('Correlation ID is required')
    return pingDatabase(this.env.DB)
  }
}
