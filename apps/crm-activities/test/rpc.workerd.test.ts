import { env } from 'cloudflare:workers'
import { bindGroups, pingDatabase } from '@crm/contracts/rpc'
import { expect, it } from 'vitest'
import { companiesNeedingNextStep } from '../src/next-step'

const taskFilterBinds = 2

function ids(count: number) {
  return Array.from({ length: count }, (_, index) =>
    `00000000-0000-4000-8000-${String(index).padStart(12, '0')}`)
}

it('pings the activities database', async () => {
  await expect(pingDatabase(env.DB)).resolves.toEqual({ ok: true })
})

it('returns an empty batch before SQL', async () => {
  const unavailable = {
    prepare() {
      throw new Error('database was used')
    },
  } as unknown as D1Database
  await expect(companiesNeedingNextStep(unavailable, [])).resolves.toEqual(new Set())
})

it('returns companies with an unfinished task and omits the rest', async () => {
  const open = 'cccccccc-cccc-4ccc-8ccc-ccccccccccc1'
  const done = 'cccccccc-cccc-4ccc-8ccc-ccccccccccc2'
  const note = 'cccccccc-cccc-4ccc-8ccc-ccccccccccc3'
  const missing = 'cccccccc-cccc-4ccc-8ccc-ccccccccccc4'
  await env.DB.prepare(
    `insert into activities (id, company_id, type, body, is_completed, created_at)
     values (?, ?, 'TASK', 'Open', 0, '2026-01-01'),
            (?, ?, 'TASK', 'Done', 1, '2026-01-01'),
            (?, ?, 'NOTE', 'Note', 0, '2026-01-01')`,
  ).bind(
    'dddddddd-dddd-4ddd-8ddd-ddddddddddd1', open,
    'dddddddd-dddd-4ddd-8ddd-ddddddddddd2', done,
    'dddddddd-dddd-4ddd-8ddd-ddddddddddd3', note,
  ).run()
  const needing = await companiesNeedingNextStep(env.DB, [open, open, done, note, missing])
  expect([...needing]).toEqual([open])
})

it('puts later ids in the next group when task filters use two binds', () => {
  const companyIds = ids(91)
  const groups = bindGroups(companyIds, taskFilterBinds)
  expect(groups[0]).toHaveLength(88)
  expect(groups[1]).toEqual(companyIds.slice(88))
  expect(groups[0]).not.toContain(companyIds[90])
})

it('checks a batch larger than one parameter group', async () => {
  await expect(companiesNeedingNextStep(env.DB, ids(91))).resolves.toEqual(new Set())
})
