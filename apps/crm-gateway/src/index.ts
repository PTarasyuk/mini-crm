import { Hono } from 'hono'
import { requireCommandAccess } from './auth/authorize'
import { createWorkerAuth } from './auth/auth'
import { createIdentityRoutes } from './auth/users-admin'
import { createDealRoutes } from './deals/deal-routes'
import type { GatewayAppEnv } from './gateway-env'

const app = new Hono<GatewayAppEnv>()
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
  return requireCommandAccess(c as unknown as Parameters<typeof requireCommandAccess>[0], next)
})
app.all('/api/directory/*', c => c.env.DIRECTORY_RPC.dispatch(c.req.raw))
app.route('/api/deals', createDealRoutes())
app.all('/api/activities', c => c.env.ACTIVITIES_RPC.dispatch(c.req.raw))
app.all('/api/activities/*', c => c.env.ACTIVITIES_RPC.dispatch(c.req.raw))
app.route('/api/identity', createIdentityRoutes() as unknown as Hono<GatewayAppEnv>)
export default app
