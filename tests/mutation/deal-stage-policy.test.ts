import { describe, expect, it } from 'vitest'
import { isStageEdgeAllowed } from '../../apps/crm-monolith/src/deals/deal-stage-policy'

const stages = ['NEW', 'QUALIFICATION', 'PROPOSAL', 'WON', 'LOST'] as const
const allowedEdges = new Set([
  'NEW:QUALIFICATION',
  'QUALIFICATION:PROPOSAL',
  'PROPOSAL:WON',
  'PROPOSAL:LOST',
  'LOST:QUALIFICATION',
])

describe('Deal stage graph', () => {
  for (const current of stages) {
    for (const next of stages) {
      const isAllowed = allowedEdges.has(`${current}:${next}`)
      it(`checks ${current} to ${next}`, () => {
        expect(isStageEdgeAllowed(current, next)).toBe(isAllowed)
      })
    }
  }
})
