import { WorkerEntrypoint } from 'cloudflare:workers'
import { Hono } from 'hono'
import { createActivityRoutes } from './activity-routes'
import { companiesNeedingNextStep as findCompaniesNeedingNextStep } from './next-step'

const app = new Hono<{ Bindings: Env }>()
app.route('/api/activities', createActivityRoutes())

export class ActivitiesRpc extends WorkerEntrypoint<Env> {
  async dispatch(request: Request): Promise<Response> {
    return app.fetch(request, this.env, this.ctx)
  }

  async companiesNeedingNextStep(companyIds: string[]): Promise<string[]> {
    const needing = await findCompaniesNeedingNextStep(this.env.DB, companyIds)
    return [...needing]
  }
}

export default {
  fetch() {
    return new Response(null, { status: 404 })
  },
}
