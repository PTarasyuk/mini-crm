import { Hono } from 'hono'
import type { GatewayAppEnv } from './gateway-env'

export function createHealthRoutes() {
  const routes = new Hono<GatewayAppEnv>()
  routes.get('/live', c => c.json({ ok: true }))
  routes.get('/ready', async c => {
    try {
      const correlationId = c.get('correlationId')
      await Promise.all([
        c.env.DIRECTORY_RPC.ping(correlationId),
        c.env.DEALS_RPC.ping(correlationId),
        c.env.ACTIVITIES_RPC.ping(correlationId),
        c.env.IDENTITY_DB.prepare('SELECT 1').first(),
      ])
      return c.json({ ok: true })
    } catch {
      return c.json({
        ok: false,
        code: 'STORE_UNAVAILABLE',
        message: 'A required database is unavailable',
        correlationId: c.get('correlationId'),
      }, 503)
    }
  })
  return routes
}
