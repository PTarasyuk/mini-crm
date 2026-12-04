import { createWorkerAuth, type AuthEnv } from './auth'
import { deactivateAccount } from './users-admin'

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
  await deactivateAccount(env, userId, userId)
}
