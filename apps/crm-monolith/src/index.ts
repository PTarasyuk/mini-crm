import { Hono } from 'hono'
import { createCompanyRoutes } from './directory/company-routes'
import type { CompanyEnv } from './directory/company-routes'

const app = new Hono<CompanyEnv>()
app.get('/api/health/live', c => c.json({ ok: true }))
app.route('/api/directory/companies', createCompanyRoutes())
export default app
