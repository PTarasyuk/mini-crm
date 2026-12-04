import { env, exports } from 'cloudflare:workers'
import { expect, it } from 'vitest'
import { companiesNeedingNextStep } from '../../crm-activities/src/next-step'
import { createDealRoutes } from '../src/deals/deal-routes'
import { adminCookie } from './admin-session'

const companies = 'http://example.com/api/directory/companies'
const deals = 'http://example.com/api/deals'
const activities = 'http://example.com/api/activities'
const stores = env as typeof env & {
  DIRECTORY_DB: D1Database
  DEALS_DB: D1Database
  ACTIVITIES_DB: D1Database
}
const DB = stores.DEALS_DB

type Deal = {
  id: string
  title: string
  amount: number
  currency: string
  stage: string
  closeReason: string | null
  closedByEventId: string | null
  closedFromStage: string | null
  companyId: string
  contactId: string | null
  version: number
  updatedAt: string
  needsNextStep: boolean
}

type StoredDeal = {
  stage: string
  version: number
  amount: number
}

async function send(method: string, path: string, data?: unknown) {
  return exports.default.fetch(path, {
    method,
    headers: {
      'content-type': 'application/json',
      origin: 'http://example.com',
      cookie: await adminCookie(),
    },
    body: data === undefined ? undefined : JSON.stringify(data),
  })
}

async function createCompany(name: string) {
  const response = await send('POST', companies, { name })
  expect(response.status).toBe(201)
  return response.json() as Promise<{ id: string; version: number; name: string }>
}

async function createContact(companyId: string, fullName: string) {
  const response = await send('POST', `${companies}/${companyId}/contacts`, { fullName })
  expect(response.status).toBe(201)
  return response.json() as Promise<{ id: string }>
}

async function createDeal(companyId: string, amount = 1999, contactId?: string) {
  const response = await send('POST', deals, {
    title: ' Pipeline East ',
    amount,
    currency: 'usd',
    companyId,
    ...(contactId ? { contactId } : {}),
  })
  return response
}

function stagePath(dealId: string) {
  return `${deals}/${dealId}/stage`
}

async function storedDeal(id: string) {
  return DB.prepare(
    'SELECT stage, version, amount FROM deals WHERE id = ?',
  ).bind(id).first<StoredDeal>()
}

it('advances a deal through the allowed stages and keeps WON terminal', async () => {
  const company = await createCompany('Deal North')
  const created = await createDeal(company.id)
  expect(created.status).toBe(201)
  const deal = await created.json() as Deal
  expect(deal).toEqual({
    id: expect.any(String),
    title: 'Pipeline East',
    amount: 1999,
    currency: 'USD',
    stage: 'NEW',
    closeReason: null,
    closedByEventId: null,
    closedFromStage: null,
    companyId: company.id,
    contactId: null,
    version: 1,
    updatedAt: expect.any(String),
    needsNextStep: false,
  })
  const listed = await send('GET', deals)
  expect(listed.status).toBe(200)
  expect(await listed.json()).toEqual(expect.arrayContaining([
    expect.objectContaining({ id: deal.id, stage: 'NEW', amount: 1999 }),
  ]))
  for (const [stage, version] of [['QUALIFICATION', 2], ['PROPOSAL', 3], ['WON', 4]] as const) {
    const moved = await send('POST', stagePath(deal.id), { stage })
    expect(moved.status).toBe(200)
    expect(await moved.json()).toMatchObject({ id: deal.id, stage, version, amount: 1999 })
  }
  const terminal = await send('POST', stagePath(deal.id), { stage: 'LOST' })
  expect(terminal.status).toBe(409)
  expect(await terminal.json()).toMatchObject({
    code: 'STAGE_CONFLICT',
    message: 'Stage transition is not allowed',
    correlationId: expect.any(String),
  })
  expect(await storedDeal(deal.id)).toEqual({ stage: 'WON', version: 4, amount: 1999 })
})

it('rejects a repeated or forbidden transition without changing the deal', async () => {
  const company = await createCompany('Deal Repeat')
  const deal = await (await createDeal(company.id)).json() as Deal
  expect((await send('POST', stagePath(deal.id), { stage: 'QUALIFICATION' })).status).toBe(200)
  const repeated = await send('POST', stagePath(deal.id), { stage: 'QUALIFICATION' })
  expect(repeated.status).toBe(409)
  expect(await repeated.json()).toMatchObject({ code: 'STAGE_CONFLICT' })
  expect(await storedDeal(deal.id)).toEqual({ stage: 'QUALIFICATION', version: 2, amount: 1999 })
  const forbidden = await send('POST', stagePath(deal.id), { stage: 'WON' })
  expect(forbidden.status).toBe(409)
  expect(await storedDeal(deal.id)).toEqual({ stage: 'QUALIFICATION', version: 2, amount: 1999 })
})

it('requires a positive amount before proposal or won', async () => {
  const company = await createCompany('Deal Amount')
  const created = await createDeal(company.id, 0)
  expect(created.status).toBe(201)
  const deal = await created.json() as Deal
  expect((await send('POST', stagePath(deal.id), { stage: 'QUALIFICATION' })).status).toBe(200)
  const zero = await send('POST', stagePath(deal.id), { stage: 'PROPOSAL' })
  expect(zero.status).toBe(409)
  expect(await zero.json()).toMatchObject({
    code: 'STAGE_CONFLICT',
    message: 'Stage requires a positive amount',
  })
  expect(await storedDeal(deal.id)).toEqual({ stage: 'QUALIFICATION', version: 2, amount: 0 })
  const proposal = await send('POST', stagePath(deal.id), { stage: 'PROPOSAL', amount: 1999 })
  expect(proposal.status).toBe(200)
  expect(await proposal.json()).toMatchObject({ stage: 'PROPOSAL', amount: 1999, version: 3 })
  const won = await send('POST', stagePath(deal.id), { stage: 'WON', amount: 0 })
  expect(won.status).toBe(409)
  expect(await storedDeal(deal.id)).toEqual({ stage: 'PROPOSAL', version: 3, amount: 1999 })
})

it('reopens a lost deal only with a reason and an active company', async () => {
  const company = await createCompany('Deal Reopen')
  const deal = await (await createDeal(company.id)).json() as Deal
  expect((await send('POST', stagePath(deal.id), { stage: 'QUALIFICATION' })).status).toBe(200)
  expect((await send('POST', stagePath(deal.id), { stage: 'PROPOSAL' })).status).toBe(200)
  const lost = await send('POST', stagePath(deal.id), { stage: 'LOST', reason: 'budget' })
  expect(lost.status).toBe(200)
  expect(await lost.json()).toMatchObject({ stage: 'LOST', closeReason: 'budget', version: 4 })
  const blank = await send('POST', stagePath(deal.id), { stage: 'QUALIFICATION', reason: ' ' })
  expect(blank.status).toBe(409)
  expect(await blank.json()).toMatchObject({
    code: 'STAGE_CONFLICT',
    message: 'Reopening a lost deal requires a reason',
  })
  expect(await storedDeal(deal.id)).toEqual({ stage: 'LOST', version: 4, amount: 1999 })
  await stores.DIRECTORY_DB.prepare(`UPDATE companies SET status = 'ARCHIVED' WHERE id = ?`).bind(company.id).run()
  const archived = await send('POST', stagePath(deal.id), {
    stage: 'QUALIFICATION',
    reason: 'The company returned',
  })
  expect(archived.status).toBe(422)
  expect(await archived.json()).toMatchObject({
    code: 'INVALID_REFERENCE',
    message: 'Company is archived',
    correlationId: expect.any(String),
  })
  expect(await storedDeal(deal.id)).toEqual({ stage: 'LOST', version: 4, amount: 1999 })
  await stores.DIRECTORY_DB.prepare(`UPDATE companies SET status = 'ACTIVE' WHERE id = ?`).bind(company.id).run()
  const reopened = await send('POST', stagePath(deal.id), {
    stage: 'QUALIFICATION',
    reason: 'The company returned',
  })
  expect(reopened.status).toBe(200)
  expect(await reopened.json()).toMatchObject({
    stage: 'QUALIFICATION',
    closeReason: null,
    version: 5,
  })
})

it('rejects a change to the amount of a closed deal', async () => {
  const company = await createCompany('Deal Closed Amount')
  const deal = await (await createDeal(company.id)).json() as Deal
  expect((await send('POST', stagePath(deal.id), { stage: 'QUALIFICATION' })).status).toBe(200)
  expect((await send('POST', stagePath(deal.id), { stage: 'PROPOSAL' })).status).toBe(200)
  expect((await send('POST', stagePath(deal.id), { stage: 'WON' })).status).toBe(200)
  const changed = await send('POST', stagePath(deal.id), { stage: 'LOST', amount: 5000 })
  expect(changed.status).toBe(409)
  expect(await changed.json()).toMatchObject({
    code: 'STAGE_CONFLICT',
    message: 'Closed deal amount cannot change',
  })
  expect(await storedDeal(deal.id)).toEqual({ stage: 'WON', version: 4, amount: 1999 })
})

it('keeps one transition when two requests race', async () => {
  const company = await createCompany('Deal Race')
  const deal = await (await createDeal(company.id)).json() as Deal
  const replies = await Promise.all([
    send('POST', stagePath(deal.id), { stage: 'QUALIFICATION' }),
    send('POST', stagePath(deal.id), { stage: 'QUALIFICATION' }),
  ])
  expect(replies.map(response => response.status).sort()).toEqual([200, 409])
  const conflict = replies.find(response => response.status === 409)
  expect(await conflict?.json()).toMatchObject({
    code: 'STAGE_CONFLICT',
    correlationId: expect.any(String),
  })
  expect(await storedDeal(deal.id)).toEqual({ stage: 'QUALIFICATION', version: 2, amount: 1999 })
})

it('rejects invalid deal input, an unknown deal, and a bad company reference', async () => {
  const company = await createCompany('Deal Validation')
  const other = await createCompany('Deal Other')
  const contact = await createContact(other.id, 'Foreign Contact')
  const invalid = await send('POST', deals, { title: ' ', amount: 1999, companyId: company.id })
  expect(invalid.status).toBe(400)
  expect(await invalid.json()).toMatchObject({
    code: 'INVALID_INPUT',
    correlationId: expect.any(String),
    fieldErrors: { title: expect.arrayContaining([expect.any(String)]) },
  })
  const absent = await send('POST', deals, {
    title: 'Missing company',
    amount: 1999,
    companyId: '00000000-0000-4000-8000-000000000201',
  })
  expect(absent.status).toBe(422)
  expect(await absent.json()).toMatchObject({
    code: 'INVALID_REFERENCE',
    message: 'Company is not active',
  })
  const foreign = await send('POST', deals, {
    title: 'Foreign contact',
    amount: 1999,
    companyId: company.id,
    contactId: contact.id,
  })
  expect(foreign.status).toBe(422)
  expect(await foreign.json()).toMatchObject({
    code: 'INVALID_REFERENCE',
    message: 'Contact does not belong to the company',
  })
  const saved = await DB.prepare(
    'SELECT count(*) AS total FROM deals WHERE company_id = ?',
  ).bind(company.id).first<{ total: number }>()
  expect(saved?.total).toBe(0)
  const missing = await send('POST', stagePath('00000000-0000-4000-8000-000000000202'), {
    stage: 'QUALIFICATION',
  })
  expect(missing.status).toBe(404)
  expect(await missing.json()).toMatchObject({ code: 'NOT_FOUND', message: 'Deal not found' })
  const malformed = await send('POST', stagePath('invalid-id'), { stage: 'QUALIFICATION' })
  expect(malformed.status).toBe(400)
  expect(await malformed.json()).toMatchObject({
    fieldErrors: { dealId: ['Expected a UUID'] },
  })
})

it('returns the contract envelope when D1 is unavailable', async () => {
  const unavailable = {
    prepare() {
      throw new Error('Simulated D1 unavailability')
    },
  } as unknown as D1Database
  const response = await createDealRoutes().fetch(
    new Request('http://example.com/'),
    { DB: unavailable },
  )
  expect(response.status).toBe(503)
  expect(await response.json()).toMatchObject({
    code: 'STORE_UNAVAILABLE',
    message: 'Deal data is unavailable',
    correlationId: expect.any(String),
  })
})

it('returns no next-step companies without querying when the id set is empty', async () => {
  const unavailable = {
    prepare() {
      throw new Error('Activity query should not run')
    },
  } as unknown as D1Database
  await expect(companiesNeedingNextStep(unavailable, [])).resolves.toEqual(new Set())
})

it('sets needsNextStep from an unfinished task and ignores other activity types', async () => {
  const open = await createCompany('Next Open')
  const quiet = await createCompany('Next Quiet')
  expect((await send('POST', activities, {
    companyId: open.id, type: 'NOTE', body: 'note',
  })).status).toBe(201)
  expect((await send('POST', activities, {
    companyId: open.id, type: 'CALL', body: 'call',
  })).status).toBe(201)
  expect((await send('POST', activities, {
    companyId: open.id,
    type: 'TASK',
    body: 'overdue',
    dueAt: '2020-01-01T00:00:00.000Z',
  })).status).toBe(201)
  expect((await send('POST', activities, {
    companyId: open.id, type: 'TASK', body: 'undated',
  })).status).toBe(201)
  const finished = await send('POST', activities, {
    companyId: open.id,
    type: 'TASK',
    body: 'done',
    dueAt: '2026-12-04T00:00:00.000Z',
  })
  expect(finished.status).toBe(201)
  const finishedId = (await finished.json() as { id: string }).id
  expect((await send('POST', `${activities}/${finishedId}/complete`)).status).toBe(200)

  const systemId = crypto.randomUUID()
  const createdAt = '2026-01-01T00:00:00.000Z'
  await stores.ACTIVITIES_DB.prepare(
    `INSERT INTO activities
      (id, company_id, deal_id, type, body, is_completed, due_at, created_at)
     VALUES (?, ?, NULL, 'SYSTEM', 'audit', 0, NULL, ?)`,
  ).bind(systemId, quiet.id, createdAt).run()
  const quietTask = await send('POST', activities, {
    companyId: quiet.id, type: 'TASK', body: 'closed',
  })
  expect(quietTask.status).toBe(201)
  const quietTaskId = (await quietTask.json() as { id: string }).id
  expect((await send('POST', `${activities}/${quietTaskId}/complete`)).status).toBe(200)
  const denied = await send('POST', `${activities}/${systemId}/complete`)
  expect(denied.status).toBe(403)

  const openDeal = await createDeal(open.id)
  const quietDeal = await createDeal(quiet.id)
  expect(openDeal.status).toBe(201)
  expect(quietDeal.status).toBe(201)
  const listed = await send('GET', deals)
  expect(listed.status).toBe(200)
  const rows = await listed.json() as Deal[]
  expect(rows.find(row => row.companyId === open.id)?.needsNextStep).toBe(true)
  expect(rows.find(row => row.companyId === quiet.id)?.needsNextStep).toBe(false)
  const stored = await stores.ACTIVITIES_DB.prepare(
    'SELECT type, body, is_completed, created_at FROM activities WHERE id = ?',
  ).bind(systemId).first<{
    type: string
    body: string
    is_completed: number
    created_at: string
  }>()
  expect(stored).toEqual({
    type: 'SYSTEM',
    body: 'audit',
    is_completed: 0,
    created_at: createdAt,
  })
})
