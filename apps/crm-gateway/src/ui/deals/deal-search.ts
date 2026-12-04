export const dealStages = ['NEW', 'QUALIFICATION', 'PROPOSAL', 'WON', 'LOST'] as const
export type DealStage = (typeof dealStages)[number]
export const dealOrders = ['updated', 'title'] as const
export type DealOrder = (typeof dealOrders)[number]

export type DealSearch = {
  stage?: DealStage
  order: DealOrder
  page: number
}

export const dealPageSize = 10

export function parseDealSearch(search: Record<string, unknown>): DealSearch {
  const stage = readStage(search.stage)
  const order = readOrder(search.order)
  const page = readPage(search.page)
  return stage === undefined ? { order, page } : { stage, order, page }
}

export function dealQueryKey(search: DealSearch) {
  return ['deals', search.stage ?? 'all', search.order, search.page] as const
}

export function formatMinorAmount(amount: number, currency: string) {
  return `${(amount / 100).toFixed(2)} ${currency}`
}

export function selectDealPage<T extends {
  id: string
  title: string
  stage: string
  updatedAt: string
}>(deals: readonly T[], search: DealSearch) {
  const filtered = deals.filter(deal => search.stage === undefined || deal.stage === search.stage)
  const sorted = [...filtered].sort((left, right) => {
    const primary = search.order === 'title'
      ? left.title.localeCompare(right.title)
      : left.updatedAt.localeCompare(right.updatedAt)
    return primary || left.id.localeCompare(right.id)
  })
  const pageCount = Math.max(1, Math.ceil(sorted.length / dealPageSize))
  const start = (search.page - 1) * dealPageSize
  return {
    rows: sorted.slice(start, start + dealPageSize),
    total: sorted.length,
    pageCount,
  }
}

function readStage(value: unknown) {
  if (value === undefined) return undefined
  if (typeof value === 'string' && dealStages.includes(value as DealStage)) return value as DealStage
  throw new Error('Invalid pipeline filters')
}

function readOrder(value: unknown): DealOrder {
  if (value === undefined) return 'updated'
  if (value === 'updated' || value === 'title') return value
  throw new Error('Invalid pipeline filters')
}

function readPage(value: unknown) {
  const page = value === undefined ? 1 : typeof value === 'number' ? value : Number(value)
  if (typeof value === 'string' && !/^\d+$/.test(value)) throw new Error('Invalid pipeline filters')
  if (!Number.isInteger(page) || page < 1) throw new Error('Invalid pipeline filters')
  return page
}
