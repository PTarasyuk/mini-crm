import { Hono } from 'hono'
import { createActivityRoutes } from './activities/activity-routes'
import { createWorkerAuth } from './auth/auth'
import { createDealRoutes } from './deals/deal-routes'
import { createCompanyRoutes } from './directory/company-routes'
import { createContactRoutes } from './directory/contact-routes'
import type { CompanyEnv } from './directory/company-routes'

const app = new Hono<CompanyEnv>()
app.get('/api/health/live', c => c.json({ ok: true }))
app.on(['GET', 'POST'], '/api/auth/admin/*', c => c.json({
  code: 'FORBIDDEN',
  message: 'Admin auth routes are closed',
  correlationId: crypto.randomUUID(),
}, 403))
app.on(['GET', 'POST'], '/api/auth/sign-up', c => c.json({
  code: 'FORBIDDEN',
  message: 'Self-registration is closed',
  correlationId: crypto.randomUUID(),
}, 403))
app.on(['GET', 'POST'], '/api/auth/sign-up/*', c => c.json({
  code: 'FORBIDDEN',
  message: 'Self-registration is closed',
  correlationId: crypto.randomUUID(),
}, 403))
app.on(['GET', 'POST'], '/api/auth/*', c => createWorkerAuth(c.env).handler(c.req.raw))
app.route('/api/directory/companies', createCompanyRoutes())
app.route('/api/directory/companies/:companyId/contacts', createContactRoutes())
app.route('/api/deals', createDealRoutes())
app.route('/api/activities', createActivityRoutes())
export default app
