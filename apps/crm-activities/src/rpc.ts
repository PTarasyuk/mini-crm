import { WorkerEntrypoint } from 'cloudflare:workers'
import { Hono } from 'hono'
import { pingDatabase } from '@crm/contracts/rpc'
import { createActivityRoutes } from './activity-routes'
import { companiesNeedingNextStep } from './next-step'

type ActivityBindings = { DB: D1Database }

const app = new Hono<{ Bindings: ActivityBindings }>()
app.route('/api/activities', createActivityRoutes())

export class ActivitiesRpc extends WorkerEntrypoint<ActivityBindings> {
  async dispatch(request: Request): Promise<Response> {
    return app.fetch(request, this.env, this.ctx)
  }

  async getCompaniesWithoutNextStep(
    companyIds: readonly string[],
    correlationId: string,
  ): Promise<string[]> {
    if (!correlationId) throw new Error('Correlation ID is required')
    const needing = await companiesNeedingNextStep(this.env.DB, companyIds)
    return [...needing]
  }

  async ping(correlationId: string): Promise<{ ok: true }> {
    if (!correlationId) throw new Error('Correlation ID is required')
    return pingDatabase(this.env.DB)
  }
}
