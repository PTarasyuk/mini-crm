export function activityQueryKey(companyId: string) {
  return ['activities', companyId] as const
}

export function companyNextStepQueryKey(companyId: string) {
  return ['deals', 'next-step', companyId] as const
}
