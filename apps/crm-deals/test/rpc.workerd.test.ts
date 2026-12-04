import { env } from 'cloudflare:workers'
import { pingDatabase } from '@crm/contracts/rpc'
import { expect, it } from 'vitest'
import { listDealRecords } from '../src/deal-service'

it('pings the deals database', async () => {
  await expect(pingDatabase(env.DB)).resolves.toEqual({ ok: true })
})

it('orders deals by updated time and then id', async () => {
  const earlier = 'eeeeeeee-eeee-4eee-8eee-eeeeeeeeeee1'
  const later = 'eeeeeeee-eeee-4eee-8eee-eeeeeeeeeee2'
  const sameTime = '2026-06-01T00:00:00.000Z'
  await env.DB.prepare(
    `insert into deals (id, title, amount, company_id, updated_at)
     values (?, 'Later', 10, ?, ?), (?, 'Earlier', 10, ?, ?)`,
  ).bind(
    later, 'ffffffff-ffff-4fff-8fff-fffffffffff1', sameTime,
    earlier, 'ffffffff-ffff-4fff-8fff-fffffffffff2', sameTime,
  ).run()
  const deals = await listDealRecords(env.DB)
  expect(deals.map(deal => deal.id)).toEqual([earlier, later])
})
