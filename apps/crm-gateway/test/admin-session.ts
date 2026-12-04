import { env, exports } from 'cloudflare:workers'
import { inviteUser } from '../src/auth/invitations'

const origin = 'http://example.com'
const bindings = env as typeof env & {
  IDENTITY_DB: D1Database
  BETTER_AUTH_SECRET: string
  BETTER_AUTH_URL: string
}

let pending: Promise<string> | undefined

export function adminCookie() {
  pending ??= createAdminCookie()
  return pending
}

async function createAdminCookie() {
  const email = 'maintainer@example.test'
  const password = 'maintainer-password'
  await inviteUser({
    IDENTITY_DB: bindings.IDENTITY_DB,
    BETTER_AUTH_SECRET: bindings.BETTER_AUTH_SECRET,
    BETTER_AUTH_URL: bindings.BETTER_AUTH_URL,
  }, {
    name: 'Maintainer',
    email,
    password,
  })
  await bindings.IDENTITY_DB.prepare('UPDATE "user" SET role = ? WHERE email = ?').bind('admin', email).run()
  const response = await exports.default.fetch(origin + '/api/auth/sign-in/email', {
    method: 'POST',
    headers: { 'content-type': 'application/json', origin },
    body: JSON.stringify({ email, password }),
  })
  if (response.status !== 200) throw new Error('Admin sign-in failed')
  return (response.headers.get('set-cookie') ?? '').split(';')[0]
}
