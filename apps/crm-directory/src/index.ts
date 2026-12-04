import { WorkerEntrypoint } from 'cloudflare:workers'
import { Hono } from 'hono'
import { createCompanyRoutes } from './company-routes'
import { createContactRoutes } from './contact-routes'
import { lookupCompanyContact, type CompanyContactLookup } from './public-port'

const app = new Hono<{ Bindings: Env }>()
app.route('/api/directory/companies', createCompanyRoutes())
app.route('/api/directory/companies/:companyId/contacts', createContactRoutes())

export class DirectoryRpc extends WorkerEntrypoint<Env> {
  async dispatch(request: Request): Promise<Response> {
    return app.fetch(request, this.env, this.ctx)
  }

  async lookupCompanyContact(
    companyId: string,
    contactId: string | null,
  ): Promise<CompanyContactLookup> {
    return lookupCompanyContact(this.env.DB, companyId, contactId)
  }
}

export default {
  fetch() {
    return new Response(null, { status: 404 })
  },
}
