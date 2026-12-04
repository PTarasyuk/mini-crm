import { Hono } from 'hono'
import { createActivityRoutes } from './activities/activity-routes'
import { requireCommandAccess, type AuthAppEnv } from './auth/authorize'
import { createWorkerAuth } from './auth/auth'
import { createIdentityRoutes } from './auth/users-admin'
import { createDealRoutes } from './deals/deal-routes'
import { createCompanyRoutes } from './directory/company-routes'
import { createContactRoutes } from './directory/contact-routes'

const app = new Hono<AuthAppEnv>()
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
app.use('*', async (c, next) => {
  if (!c.req.path.startsWith('/api/') || c.req.path === '/api/health/live') return next()
  return requireCommandAccess(c, next)
})
app.route('/api/directory/companies', createCompanyRoutes())
app.route('/api/directory/companies/:companyId/contacts', createContactRoutes())
app.route('/api/deals', createDealRoutes())
app.route('/api/activities', createActivityRoutes())
app.route('/api/identity', createIdentityRoutes())
export default app
