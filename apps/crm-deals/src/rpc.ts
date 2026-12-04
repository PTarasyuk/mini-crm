import { WorkerEntrypoint } from 'cloudflare:workers'
import { pingDatabase } from '@crm/contracts/rpc'
import {
  changeDealStageRecord,
  createDealRecord,
  getDealRecord,
  listDealRecords,
  type ChangeStageInput,
  type CreateDealInput,
  type DealFailure,
  type DealRecord,
} from './deal-service'
import type { CompanyContactLookup } from './deal-references'

type DealBindings = { DB: D1Database }

export class DealsRpc extends WorkerEntrypoint<DealBindings> {
  async listRecords(): Promise<DealRecord[]> {
    return listDealRecords(this.env.DB)
  }

  async getRecord(id: string): Promise<DealRecord | null> {
    return getDealRecord(this.env.DB, id)
  }

  async createRecord(input: CreateDealInput): Promise<DealRecord | DealFailure> {
    return createDealRecord(this.env.DB, input)
  }

  async changeStage(
    id: string,
    input: ChangeStageInput,
    lookup: CompanyContactLookup,
  ): Promise<DealRecord | DealFailure> {
    return changeDealStageRecord(this.env.DB, id, input, lookup)
  }

  async ping(correlationId: string): Promise<{ ok: true }> {
    if (!correlationId) throw new Error('Correlation ID is required')
    return pingDatabase(this.env.DB)
  }
}
