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
  lookupCompanyContact(companyId: string, contactId: string | null): Promise<CompanyContactLookup>
}

export type DealsBinding = {
  listRecords(): Promise<DealRecord[]>
  getRecord(id: string): Promise<DealRecord | null>
  createRecord(input: CreateDealInput): Promise<DealRecord>
  changeStage(
    id: string,
    input: ChangeStageInput,
    lookup: CompanyContactLookup,
  ): Promise<DealRecord | DealFailure>
}

export type ActivitiesBinding = {
  dispatch(request: Request): Promise<Response>
  companiesNeedingNextStep(companyIds: string[]): Promise<string[]>
}

export type GatewayAppEnv = {
  Bindings: AuthEnv & {
    DIRECTORY_RPC: DirectoryBinding
    DEALS_RPC: DealsBinding
    ACTIVITIES_RPC: ActivitiesBinding
  }
  Variables: {
    actorId: string
  }
}
