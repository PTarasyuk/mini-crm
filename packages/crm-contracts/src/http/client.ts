import createClient from 'openapi-fetch'
import type { paths } from './openapi'

export function createCrmClient(fetch?: typeof globalThis.fetch) {
  return createClient<paths>({ baseUrl: '', fetch })
}

export type CrmClient = ReturnType<typeof createCrmClient>

export const crmClient = createCrmClient()
