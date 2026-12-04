import { env } from 'cloudflare:workers'
import { bindGroups, pingDatabase } from '@crm/contracts/rpc'
import { expect, it } from 'vitest'
import { resolveEntities } from '../src/rpc'

const correlationId = '11111111-1111-4111-8111-111111111111'

function ids(count: number) {
  return Array.from({ length: count }, (_, index) =>
    `00000000-0000-4000-8000-${String(index).padStart(12, '0')}`)
}

it('pings the directory database', async () => {
  await expect(pingDatabase(env.DB)).resolves.toEqual({ ok: true })
})

it('returns an empty batch before SQL', async () => {
  const unavailable = {
    prepare() {
      throw new Error('database was used')
    },
  } as unknown as D1Database
  await expect(resolveEntities(unavailable, {
    companyIds: [],
    contactIds: [],
    correlationId,
  })).resolves.toEqual({ companies: {}, contacts: {} })
})

it('returns present rows and omits missing ids', async () => {
  const active = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa1'
  const archived = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa2'
  const missing = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa3'
  const owned = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbb1'
  const foreign = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbb2'
  const missingContact = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbb3'
  await env.DB.prepare(
    `insert into companies (id, name, status, version, created_at, updated_at)
     values (?, 'Active', 'ACTIVE', 4, '2026-01-01', '2026-01-02'),
            (?, 'Archived', 'ARCHIVED', 2, '2026-01-01', '2026-01-02')`,
  ).bind(active, archived).run()
  await env.DB.prepare(
    `insert into contacts (id, company_id, full_name, is_primary)
     values (?, ?, 'Owned', 0), (?, ?, 'Foreign', 0)`,
  ).bind(owned, active, foreign, archived).run()
  const resolved = await resolveEntities(env.DB, {
    companyIds: [active, active, archived, missing],
    contactIds: [owned, foreign, missingContact],
    correlationId,
  })
  expect(resolved.companies).toEqual({
    [active]: { status: 'ACTIVE', version: 4 },
    [archived]: { status: 'ARCHIVED', version: 2 },
  })
  expect(resolved.contacts).toEqual({
    [owned]: { companyId: active },
    [foreign]: { companyId: archived },
  })
  expect(resolved.companies[missing]).toBeUndefined()
  expect(resolved.contacts[missingContact]).toBeUndefined()
})

it('removes duplicate ids', () => {
  expect(bindGroups(['same', 'same', 'other'])).toEqual([['same', 'other']])
})

it('puts the 91st unique id in the next group', () => {
  const companyIds = ids(91)
  const groups = bindGroups(companyIds)
  expect(groups).toHaveLength(2)
  expect(groups[0]).toHaveLength(90)
  expect(groups[1]).toEqual([companyIds[90]])
})

it('resolves a batch larger than 90 parameters', async () => {
  const resolved = await resolveEntities(env.DB, {
    companyIds: ids(91),
    contactIds: ids(91),
    correlationId,
  })
  expect(resolved).toEqual({ companies: {}, contacts: {} })
})
