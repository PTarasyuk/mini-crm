import { betterAuth } from 'better-auth'
import { drizzleAdapter } from 'better-auth/adapters/drizzle'
import { drizzle } from 'drizzle-orm/d1'
import { authOptions } from './options'
import * as schema from './schema'

export type AuthEnv = {
  IDENTITY_DB: D1Database
  BETTER_AUTH_SECRET: string
  BETTER_AUTH_URL: string
}

export function createWorkerAuth(env: AuthEnv) {
  return betterAuth({
    ...authOptions,
    baseURL: env.BETTER_AUTH_URL,
    secret: env.BETTER_AUTH_SECRET,
    database: drizzleAdapter(drizzle(env.IDENTITY_DB, { schema }), {
      provider: 'sqlite',
      schema,
    }),
  })
}
