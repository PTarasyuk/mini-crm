import type { deals } from './schema'

type DealStage = (typeof deals.$inferSelect)['stage']

const nextStages: Readonly<Record<DealStage, readonly DealStage[]>> = {
  NEW: ['QUALIFICATION'],
  QUALIFICATION: ['PROPOSAL'],
  PROPOSAL: ['WON', 'LOST'],
  WON: [],
  LOST: ['QUALIFICATION'],
}

export function isStageEdgeAllowed(current: DealStage, next: DealStage): boolean {
  return nextStages[current].includes(next)
}
