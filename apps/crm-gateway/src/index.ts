import { readCorrelationId } from '@crm/contracts/rpc'
import { Hono } from 'hono'
import type { Context } from 'hono'
import { requireCommandAccess } from './auth/authorize'
import { createWorkerAuth } from './auth/auth'
import { createIdentityRoutes } from './auth/users-admin'
import { createDealRoutes } from './deals/deal-routes'
import type { GatewayAppEnv } from './gateway-env'
import { createHealthRoutes } from './health'

function correlatedRequest(c: Context<GatewayAppEnv>) {
  const headers = new Headers(c.req.raw.headers)
  headers.set('x-correlation-id', c.get('correlationId'))
  return new Request(c.req.raw, { headers })
}

const app = new Hono<GatewayAppEnv>()
app.use('*', async (c, next) => {
  c.set('correlationId', readCorrelationId(c.req.header('x-correlation-id')))
  await next()
})
app.route('/api/health', createHealthRoutes())
app.on(['GET', 'POST'], '/api/auth/admin/*', c => c.json({
  code: 'FORBIDDEN',
  message: 'Admin auth routes are closed',
  correlationId: c.get('correlationId'),
}, 403))
app.on(['GET', 'POST'], '/api/auth/sign-up', c => c.json({
  code: 'FORBIDDEN',
  message: 'Self-registration is closed',
  correlationId: c.get('correlationId'),
}, 403))
app.on(['GET', 'POST'], '/api/auth/sign-up/*', c => c.json({
  code: 'FORBIDDEN',
  message: 'Self-registration is closed',
  correlationId: c.get('correlationId'),
}, 403))
app.on(['GET', 'POST'], '/api/auth/*', c => createWorkerAuth(c.env).handler(c.req.raw))
app.use('*', async (c, next) => {
  if (!c.req.path.startsWith('/api/') || c.req.path.startsWith('/api/health/')) return next()
  return requireCommandAccess(c as unknown as Parameters<typeof requireCommandAccess>[0], next)
})
app.all('/api/directory/*', c => c.env.DIRECTORY_RPC.dispatch(correlatedRequest(c)))
app.route('/api/deals', createDealRoutes())
app.all('/api/activities', c => c.env.ACTIVITIES_RPC.dispatch(correlatedRequest(c)))
app.all('/api/activities/*', c => c.env.ACTIVITIES_RPC.dispatch(correlatedRequest(c)))
app.route('/api/identity', createIdentityRoutes() as unknown as Hono<GatewayAppEnv>)
export default app
