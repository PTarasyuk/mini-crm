import { env, exports } from 'cloudflare:workers'
import { expect, it } from 'vitest'
import app from '../src/index'

const url = 'http://example.com/api/health/live'

it('returns the health response', async () => {
  const response = await exports.default.fetch(url)
  expect(response.status).toBe(200)
  expect(await response.json()).toEqual({ ok: true })
})

it('rejects an unsupported method', async () => {
  const response = await exports.default.fetch(url, { method: 'POST' })
  expect(response.status).toBe(404)
})

it('reports ready when the four databases answer', async () => {
  const response = await exports.default.fetch('http://example.com/api/health/ready')
  expect(response.status).toBe(200)
  expect(await response.json()).toEqual({ ok: true })
})

it('keeps liveness when one database is unavailable', async () => {
  const bindings = {
    ...env,
    DEALS_RPC: {
      ping() {
        return Promise.reject(new Error('deals down'))
      },
    },
  }
  const live = await app.fetch(new Request(url), bindings)
  expect(live.status).toBe(200)
  expect(await live.json()).toEqual({ ok: true })
  const correlationId = '22222222-2222-4222-8222-222222222222'
  const ready = await app.fetch(new Request('http://example.com/api/health/ready', {
    headers: { 'x-correlation-id': correlationId },
  }), bindings)
  expect(ready.status).toBe(503)
  expect(await ready.json()).toEqual({
    ok: false,
    code: 'STORE_UNAVAILABLE',
    message: 'A required database is unavailable',
    correlationId,
  })
})
