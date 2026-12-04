import { createWorkerAuth, type AuthEnv } from './auth'

export type Invitation = {
  name: string
  email: string
  password: string
}

export async function inviteUser(env: AuthEnv, invitation: Invitation) {
  const auth = createWorkerAuth(env)
  return auth.api.createUser({
    body: {
      name: invitation.name,
      email: invitation.email,
      password: invitation.password,
      data: { emailVerified: true },
    },
  })
}

export async function deactivateUser(env: AuthEnv, userId: string) {
  await env.DB.batch([
    env.DB.prepare('UPDATE "user" SET banned = 1 WHERE id = ?').bind(userId),
    env.DB.prepare('DELETE FROM "session" WHERE user_id = ?').bind(userId),
  ])
}
