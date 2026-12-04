import { useEffect, useState } from 'react'
import { useForm } from '@tanstack/react-form'
import { useQuery } from '@tanstack/react-query'
import { coreFeatures, flexRender, useTable } from '@tanstack/react-table'
import type { ColumnDef } from '@tanstack/react-table'

type DealColumn = ColumnDef<typeof coreFeatures, Deal>
import { crmClient } from '@crm/contracts/http/client'
import type { components } from '@crm/contracts/http/openapi'
import { loadCompanies } from '../directory/public-port'
import { queryClient } from '../query/client'
import {
  dealOrders,
  dealPageSize,
  dealQueryKey,
  dealStages,
  formatMinorAmount,
  selectDealPage,
} from './deal-search'
import type { DealSearch, DealStage } from './deal-search'

export type Deal = components['schemas']['Deal']
export type CompanyOption = { id: string; name: string }
type DealDraft = { title: string; amount: number; companyId: string }

type DealsBoardProps = {
  deals?: Deal[]
  companies?: CompanyOption[]
  search?: DealSearch
  onSearchChange?: (search: DealSearch) => void
  onCreate?: (draft: DealDraft) => Promise<void>
  onStageChange?: (deal: Deal, stage: DealStage, reason: string) => Promise<void>
}

const defaultSearch: DealSearch = { order: 'updated', page: 1 }

export function DealsBoard(props: DealsBoardProps) {
  if (props.deals) {
    return (
      <DealPipeline
        deals={props.deals}
        companies={props.companies ?? []}
        search={props.search ?? defaultSearch}
        onSearchChange={props.onSearchChange ?? (() => undefined)}
        onCreate={props.onCreate ?? (async () => undefined)}
        onStageChange={props.onStageChange ?? (async () => undefined)}
        loading={false}
        loadError=""
      />
    )
  }
  return <RemoteDeals search={props.search ?? defaultSearch} onSearchChange={props.onSearchChange} />
}

function RemoteDeals({
  search,
  onSearchChange,
}: {
  search: DealSearch
  onSearchChange?: (search: DealSearch) => void
}) {
  const deals = useQuery({
    queryKey: dealQueryKey(search),
    queryFn: ({ signal }) => listDeals(signal),
    retry: false,
  })
  const companies = useQuery({
    queryKey: ['directory', 'companies'],
    queryFn: ({ signal }) => loadCompanies(signal),
    retry: false,
  })
  if (deals.isPending || companies.isPending) return <p>Loading deals</p>
  if (deals.isError || companies.isError) return <p>Could not load deals</p>
  return (
    <DealPipeline
      deals={deals.data}
      companies={companies.data.map(company => ({ id: company.id, name: company.name }))}
      search={search}
      onSearchChange={onSearchChange ?? (() => undefined)}
      loading={false}
      loadError=""
      onCreate={async draft => {
        await createDeal(draft)
        await queryClient.invalidateQueries({ queryKey: dealQueryKey(search) })
      }}
      onStageChange={async (deal, stage, reason) => {
        await changeDealStage(deal.id, stage, reason)
        await queryClient.invalidateQueries({ queryKey: dealQueryKey(search) })
      }}
    />
  )
}

function DealPipeline({
  deals,
  companies,
  search,
  onSearchChange,
  onCreate,
  onStageChange,
  loading,
  loadError,
}: {
  deals: Deal[]
  companies: CompanyOption[]
  search: DealSearch
  onSearchChange: (search: DealSearch) => void
  onCreate: (draft: DealDraft) => Promise<void>
  onStageChange: (deal: Deal, stage: DealStage, reason: string) => Promise<void>
  loading: boolean
  loadError: string
}) {
  const [notice, setNotice] = useState('')
  const page = selectDealPage(deals, search)
  const names = new Map(companies.map(company => [company.id, company.name]))
  const columns: DealColumn[] = [
    { accessorKey: 'title', header: 'Title' },
    { accessorKey: 'stage', header: 'Stage' },
    {
      id: 'amount',
      header: 'Amount',
      accessorFn: deal => formatMinorAmount(deal.amount, deal.currency),
    },
    {
      id: 'company',
      header: 'Company',
      accessorFn: deal => names.get(deal.companyId) ?? deal.companyId,
    },
    {
      id: 'change',
      header: 'Change',
      cell: ({ row }) => (
        <StageControl
          deal={row.original}
          onStageChange={async (stage, reason) => {
            setNotice('')
            try {
              await onStageChange(row.original, stage, reason)
            } catch (error) {
              setNotice(error instanceof Error ? error.message : 'Stage transition is not allowed')
              throw error
            }
          }}
        />
      ),
    },
  ]
  const table = useTable({ features: coreFeatures, data: page.rows, columns })

  return (
    <section aria-labelledby="deals-heading">
      <h2 id="deals-heading">Deals</h2>
      <DealForm
        companies={companies}
        onCreate={async draft => {
          setNotice('')
          try {
            await onCreate(draft)
          } catch (error) {
            setNotice(error instanceof Error ? error.message : 'Could not save the deal')
          }
        }}
      />
      <DealFilters search={search} onSearchChange={onSearchChange} />
      {loading && <p>Loading deals</p>}
      {loadError && <p>{loadError}</p>}
      {notice && <p role="alert">{notice}</p>}
      {!loading && !deals.length && <p>No deals yet</p>}
      {!!page.rows.length && (
        <table>
          <thead>
            {table.getHeaderGroups().map(group => (
              <tr key={group.id}>
                {group.headers.map(header => (
                  <th key={header.id}>
                    {flexRender(header.column.columnDef.header, header.getContext())}
                  </th>
                ))}
              </tr>
            ))}
          </thead>
          <tbody>
            {table.getRowModel().rows.map(row => (
              <tr key={row.id}>
                {row.getAllCells().map(cell => (
                  <td key={cell.id}>
                    {flexRender(cell.column.columnDef.cell, cell.getContext())}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      )}
      {page.pageCount > 1 && (
        <p>
          <button
            type="button"
            disabled={search.page <= 1}
            onClick={() => onSearchChange({ ...search, page: search.page - 1 })}
          >
            Previous deals
          </button>{' '}
          <span>Page {search.page} of {page.pageCount}</span>{' '}
          <button
            type="button"
            disabled={search.page >= page.pageCount}
            onClick={() => onSearchChange({ ...search, page: search.page + 1 })}
          >
            Next deals
          </button>
        </p>
      )}
      <p>{page.total} deals, {dealPageSize} per page</p>
    </section>
  )
}

function DealFilters({
  search,
  onSearchChange,
}: {
  search: DealSearch
  onSearchChange: (search: DealSearch) => void
}) {
  return (
    <div>
      <label>
        Stage filter{' '}
        <select
          aria-label="Stage filter"
          value={search.stage ?? ''}
          onChange={event => {
            const stage = event.target.value
            onSearchChange({
              ...search,
              page: 1,
              ...(stage ? { stage: stage as DealStage } : { stage: undefined }),
            })
          }}
        >
          <option value="">All stages</option>
          {dealStages.map(stage => <option key={stage} value={stage}>{stage}</option>)}
        </select>
      </label>{' '}
      <label>
        Order{' '}
        <select
          aria-label="Deal order"
          value={search.order}
          onChange={event => onSearchChange({
            ...search,
            page: 1,
            order: event.target.value as DealSearch['order'],
          })}
        >
          {dealOrders.map(order => <option key={order} value={order}>{order}</option>)}
        </select>
      </label>
    </div>
  )
}

function DealForm({
  companies,
  onCreate,
}: {
  companies: CompanyOption[]
  onCreate: (draft: DealDraft) => Promise<void>
}) {
  const form = useForm({
    defaultValues: { title: '', amount: 0, companyId: companies[0]?.id ?? '' },
    onSubmit: async ({ value }) => {
      const title = value.title.trim()
      if (!title || !Number.isInteger(value.amount) || value.amount < 0 || !value.companyId) return
      await onCreate({ title, amount: value.amount, companyId: value.companyId })
      form.reset()
    },
  })
  return (
    <form
      aria-label="Create deal"
      onSubmit={event => {
        event.preventDefault()
        event.stopPropagation()
        void form.handleSubmit()
      }}
    >
      <form.Field name="title">
        {field => (
          <label>
            Title{' '}
            <input
              name={field.name}
              value={field.state.value}
              onBlur={field.handleBlur}
              onChange={event => field.handleChange(event.target.value)}
            />
          </label>
        )}
      </form.Field>{' '}
      <form.Field name="amount">
        {field => (
          <label>
            Amount{' '}
            <input
              name={field.name}
              type="number"
              step={1}
              min={0}
              value={field.state.value}
              onBlur={field.handleBlur}
              onChange={event => field.handleChange(event.target.valueAsNumber)}
            />
          </label>
        )}
      </form.Field>{' '}
      <form.Field name="companyId">
        {field => (
          <label>
            Company{' '}
            <select
              name={field.name}
              value={field.state.value}
              onBlur={field.handleBlur}
              onChange={event => field.handleChange(event.target.value)}
            >
              {companies.map(company => (
                <option key={company.id} value={company.id}>{company.name}</option>
              ))}
            </select>
          </label>
        )}
      </form.Field>{' '}
      <button type="submit" disabled={!companies.length}>Create deal</button>
    </form>
  )
}

function StageControl({
  deal,
  onStageChange,
}: {
  deal: Deal
  onStageChange: (stage: DealStage, reason: string) => Promise<void>
}) {
  const [choice, setChoice] = useState<DealStage>(deal.stage)
  const [reason, setReason] = useState('')
  const [pending, setPending] = useState(false)
  useEffect(() => {
    setChoice(deal.stage)
  }, [deal.stage, deal.version])
  return (
    <>
      <label>
        Stage for {deal.title}{' '}
        <select
          aria-label={`Stage for ${deal.title}`}
          value={choice}
          onChange={event => setChoice(event.target.value as DealStage)}
        >
          {dealStages.map(stage => <option key={stage} value={stage}>{stage}</option>)}
        </select>
      </label>{' '}
      {deal.stage === 'LOST' && choice === 'QUALIFICATION' && (
        <label>
          Reason for {deal.title}{' '}
          <input
            aria-label={`Reason for ${deal.title}`}
            value={reason}
            onChange={event => setReason(event.target.value)}
          />
        </label>
      )}{' '}
      <button
        type="button"
        disabled={pending}
        onClick={() => {
          setPending(true)
          void onStageChange(choice, reason).catch(() => {
            setChoice(deal.stage)
          }).finally(() => setPending(false))
        }}
      >
        Change {deal.title} stage
      </button>
    </>
  )
}

async function listDeals(signal: AbortSignal) {
  const result = await crmClient.GET('/api/deals', { signal })
  if (!result.response.ok || !result.data) throw new Error('Could not load deals')
  return result.data
}

async function createDeal(draft: DealDraft) {
  const result = await crmClient.POST('/api/deals', { body: draft })
  if (!result.response.ok) {
    throw new Error(problemMessage(result.error, 'Could not save the deal'))
  }
}

async function changeDealStage(dealId: string, stage: DealStage, reason: string) {
  const result = await crmClient.POST('/api/deals/{dealId}/stage', {
    params: { path: { dealId } },
    body: reason.trim() ? { stage, reason: reason.trim() } : { stage },
  })
  if (!result.response.ok) {
    throw new Error(problemMessage(result.error, 'Stage transition is not allowed'))
  }
}

function problemMessage(error: unknown, fallback: string) {
  if (error && typeof error === 'object' && 'message' in error && typeof error.message === 'string') {
    return error.message
  }
  return fallback
}
