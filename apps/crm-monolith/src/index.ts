import { Hono } from 'hono'
import { createCompanyRoutes } from './directory/company-routes'
import { createContactRoutes } from './directory/contact-routes'
import { createDealRoutes } from './deals/deal-routes'
import type { CompanyEnv } from './directory/company-routes'

const app = new Hono<CompanyEnv>()
app.get('/api/health/live', c => c.json({ ok: true }))
app.route('/api/directory/companies', createCompanyRoutes())
app.route('/api/directory/companies/:companyId/contacts', createContactRoutes())
app.route('/api/deals', createDealRoutes())
export default app
