import { QueryClient } from '@tanstack/react-query'

export const queryClient = new QueryClient()

const privateRoots = new Set(['directory', 'deals', 'activities'])

function isPrivateQuery(query: { queryKey: readonly unknown[] }) {
  const root = query.queryKey[0]
  return typeof root === 'string' && privateRoots.has(root)
}

export async function clearPrivateSessionCache() {
  await queryClient.cancelQueries({ predicate: isPrivateQuery })
  queryClient.removeQueries({ predicate: isPrivateQuery })
}
