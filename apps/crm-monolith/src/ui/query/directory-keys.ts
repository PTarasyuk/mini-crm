export function contactQueryKey(companyId: string) {
  return ['directory', 'companies', companyId, 'contacts'] as const
}
