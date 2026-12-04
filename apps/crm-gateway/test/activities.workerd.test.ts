import { env, exports } from 'cloudflare:workers'
import { expect, it } from 'vitest'
import { adminCookie } from './admin-session'

const companies = 'http://example.com/api/directory/companies'
const activities = 'http://example.com/api/activities'
const { ACTIVITIES_DB: DB } = env as typeof env & { ACTIVITIES_DB: D1Database }

type Activity = {
  id: string
  companyId: string
  dealId: string | null
  type: string
  body: string
  isCompleted: boolean
  dueAt: string | null
  createdAt: string
}

type StoredActivity = {
  type: string
  body: string
  is_completed: number
  due_at: string | null
  created_at: string
  company_id: string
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
  return response.json() as Promise<{ id: string }>
}

async function createActivity(companyId: string, input: {
  type: 'NOTE' | 'CALL' | 'TASK'
  body: string
  dueAt?: string
}) {
  const response = await send('POST', activities, { companyId, ...input })
  expect(response.status).toBe(201)
  return response.json() as Promise<Activity>
}

it('filters activities by company and stores dueAt as UTC', async () => {
  const east = await createCompany('Activity East')
  const west = await createCompany('Activity West')
  const note = await createActivity(east.id, { type: 'NOTE', body: 'east note' })
  const task = await createActivity(east.id, {
    type: 'TASK',
    body: 'east task',
    dueAt: '2026-12-04T10:00:00+02:00',
  })
  await createActivity(west.id, { type: 'CALL', body: 'west call' })

  const listed = await send('GET', `${activities}?companyId=${east.id}`)
  expect(listed.status).toBe(200)
  const rows = await listed.json() as Activity[]
  expect(rows.map(row => row.id).sort()).toEqual([note.id, task.id].sort())
  expect(rows.every(row => row.companyId === east.id)).toBe(true)
  expect(rows.find(row => row.id === task.id)?.dueAt).toBe('2026-12-04T08:00:00.000Z')

  const westList = await send('GET', `${activities}?companyId=${west.id}`)
  const westRows = await westList.json() as Activity[]
  expect(westRows.map(row => row.companyId)).toEqual([west.id])
  expect(westRows.some(row => row.id === note.id)).toBe(false)
})

it('rejects a client SYSTEM activity and leaves a stored SYSTEM row unchanged', async () => {
  const company = await createCompany('Activity Audit')
  const denied = await send('POST', activities, {
    companyId: company.id,
    type: 'SYSTEM',
    body: 'client audit',
  })
  expect(denied.status).toBe(403)
  const problem = await denied.json() as { code: string; message: string; correlationId: string }
  expect(problem).toEqual({
    code: 'FORBIDDEN',
    message: 'SYSTEM activities cannot be changed',
    correlationId: expect.any(String),
  })

  const id = crypto.randomUUID()
  const createdAt = '2026-01-01T00:00:00.000Z'
  await DB.prepare(
    `INSERT INTO activities
      (id, company_id, deal_id, type, body, is_completed, due_at, created_at)
     VALUES (?, ?, NULL, 'SYSTEM', 'audit', 0, NULL, ?)`,
  ).bind(id, company.id, createdAt).run()

  const completed = await send('POST', `${activities}/${id}/complete`)
  expect(completed.status).toBe(403)
  expect(await completed.json()).toMatchObject({ code: 'FORBIDDEN' })

  const stored = await DB.prepare(
    `SELECT type, body, is_completed, due_at, created_at, company_id
     FROM activities WHERE id = ?`,
  ).bind(id).first<StoredActivity>()
  expect(stored).toEqual({
    type: 'SYSTEM',
    body: 'audit',
    is_completed: 0,
    due_at: null,
    created_at: createdAt,
    company_id: company.id,
  })
})

it('completes an open TASK', async () => {
  const company = await createCompany('Activity Tasks')
  const task = await createActivity(company.id, { type: 'TASK', body: 'call back' })
  expect(task.isCompleted).toBe(false)

  const completed = await send('POST', `${activities}/${task.id}/complete`)
  expect(completed.status).toBe(200)
  expect(await completed.json()).toMatchObject({ id: task.id, isCompleted: true, type: 'TASK' })
})
