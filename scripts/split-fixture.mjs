import { createHash } from 'node:crypto'
import { readFile, writeFile } from 'node:fs/promises'

const owners = {
  directory: ['companies', 'contacts'],
  deals: ['deals'],
  activities: ['activities'],
  gateway: ['user', 'account', 'session', 'verification'],
}

const files = {
  directory: '/tmp/mini-crm-directory-seed.sql',
  deals: '/tmp/mini-crm-deals-seed.sql',
  activities: '/tmp/mini-crm-activities-seed.sql',
  gateway: '/tmp/mini-crm-identity-seed.sql',
}

const input = process.argv[2]
if (!input) throw new Error('Usage: node scripts/split-fixture.mjs <export.sql>')

const sql = await readFile(input, 'utf8')
const inserts = new Map(Object.values(owners).flat().map(table => [table, []]))
for (const line of sql.split('\n')) {
  const match = /^INSERT INTO "([A-Za-z_]+)"/.exec(line)
  if (!match || !inserts.has(match[1])) continue
  inserts.get(match[1]).push(line)
}

for (const [owner, tables] of Object.entries(owners)) {
  const lines = []
  for (const table of tables) {
    const rows = inserts.get(table)
    lines.push(...rows)
    const hash = createHash('sha256').update(rows.join('\n')).digest('hex')
    console.log(`${owner}.${table} count=${rows.length} hash=${hash}`)
  }
  await writeFile(files[owner], lines.join('\n') + (lines.length ? '\n' : ''))
  console.log(`wrote ${files[owner]}`)
}
