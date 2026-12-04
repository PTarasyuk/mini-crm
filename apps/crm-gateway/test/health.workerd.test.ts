import { exports } from 'cloudflare:workers'
import { expect, it } from 'vitest'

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
