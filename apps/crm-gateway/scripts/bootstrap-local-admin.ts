import { loadEnvFile } from 'node:process'
import { getPlatformProxy } from 'wrangler'
import { createWorkerAuth } from '../src/auth/auth'

loadEnvFile('.dev.vars')

const url = process.env.BETTER_AUTH_URL
const secret = process.env.BETTER_AUTH_SECRET
const password = process.env.CRM_LOCAL_ADMIN_PASSWORD
if (url !== 'http://localhost:8787' || !secret || !password) {
  throw new Error('Set the local auth URL, secret, and bootstrap password')
}

const platform = await getPlatformProxy<{ IDENTITY_DB: D1Database }>({
  configPath: './wrangler.jsonc',
  persist: true,
  remoteBindings: false,
})

try {
  const { IDENTITY_DB } = platform.env
  const existing = await IDENTITY_DB.prepare('SELECT 1 AS present FROM "user" LIMIT 1').first()
  if (existing) throw new Error('Local Identity already contains users')
  const auth = createWorkerAuth({
    IDENTITY_DB,
    BETTER_AUTH_SECRET: secret,
    BETTER_AUTH_URL: url,
  })
  await auth.api.createUser({
    body: {
      name: 'Local Admin',
      email: 'admin@example.test',
      password,
      role: 'admin',
      data: { emailVerified: true },
    },
  })
  console.log('Local Admin created: admin@example.test')
} finally {
  await platform.dispose()
}
