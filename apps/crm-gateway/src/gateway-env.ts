import type { ResolveEntitiesQuery, ResolveEntitiesResult } from '@crm/contracts/rpc'
import type { AuthEnv } from './auth/auth'
import type { CompanyContactLookup } from '../../crm-deals/src/deal-references'
import type {
  ChangeStageInput,
  CreateDealInput,
  DealFailure,
  DealRecord,
} from '../../crm-deals/src/deal-service'

export type DirectoryBinding = {
  dispatch(request: Request): Promise<Response>
  resolveEntities(query: ResolveEntitiesQuery): Promise<ResolveEntitiesResult>
  ping(correlationId: string): Promise<{ ok: true }>
}

export type DealsBinding = {
  listRecords(): Promise<DealRecord[]>
  getRecord(id: string): Promise<DealRecord | null>
  createRecord(input: CreateDealInput): Promise<DealRecord | DealFailure>
  changeStage(
    id: string,
    input: ChangeStageInput,
    lookup: CompanyContactLookup,
  ): Promise<DealRecord | DealFailure>
  ping(correlationId: string): Promise<{ ok: true }>
}

export type ActivitiesBinding = {
  dispatch(request: Request): Promise<Response>
  getCompaniesWithoutNextStep(companyIds: readonly string[], correlationId: string): Promise<string[]>
  ping(correlationId: string): Promise<{ ok: true }>
}

export type GatewayAppEnv = {
  Bindings: AuthEnv & {
    DIRECTORY_RPC: DirectoryBinding
    DEALS_RPC: DealsBinding
    ACTIVITIES_RPC: ActivitiesBinding
  }
  Variables: {
    actorId: string
    correlationId: string
  }
}
