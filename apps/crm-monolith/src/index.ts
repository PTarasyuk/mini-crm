import { Hono } from 'hono'

const app = new Hono()
app.get('/api/health/live', c => c.json({ ok: true }))
export default app
