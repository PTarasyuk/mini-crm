import { betterAuth } from 'better-auth'
import { authOptions } from './options'

export const auth = betterAuth({
  ...authOptions,
  baseURL: 'http://localhost:8787',
})
