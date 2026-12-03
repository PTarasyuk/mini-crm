import { useState } from 'react'
import type { Meta, StoryObj } from '@storybook/react'
import { expect, fireEvent, userEvent, within } from '@storybook/test'
import { DealsBoard } from '../../../crm-monolith/src/ui/deals/DealsBoard'
import type { Deal } from '../../../crm-monolith/src/ui/deals/DealsBoard'
import type { DealSearch } from '../../../crm-monolith/src/ui/deals/deal-search'

const company = {
  id: '00000000-0000-4000-8000-000000000010',
  name: 'Example Company',
}

function createdDeal(title: string, amount: number): Deal {
  return {
    id: '00000000-0000-4000-8000-0000000000d1',
    title,
    amount,
    currency: 'USD',
    stage: 'NEW',
    closeReason: null,
    closedByEventId: null,
    closedFromStage: null,
    companyId: company.id,
    contactId: null,
    version: 1,
    updatedAt: '2026-12-04T00:00:00.000Z',
    needsNextStep: false,
  }
}

function DealFormFixture() {
  const [deals, setDeals] = useState<Deal[]>([])
  const [search, setSearch] = useState<DealSearch>({ order: 'updated', page: 1 })
  return (
    <DealsBoard
      deals={deals}
      companies={[company]}
      search={search}
      onSearchChange={setSearch}
      onCreate={async draft => {
        setDeals([createdDeal(draft.title, draft.amount)])
      }}
    />
  )
}

function EmptyPipelineFixture() {
  const [search, setSearch] = useState<DealSearch>({ order: 'title', page: 1 })
  return (
    <DealsBoard
      deals={[]}
      companies={[]}
      search={search}
      onSearchChange={setSearch}
    />
  )
}

const meta = {
  id: 'crm-deals-board',
  component: DealsBoard,
} satisfies Meta<typeof DealsBoard>

export default meta
type Story = StoryObj<typeof meta>

export const DealForm: Story = {
  render: () => <DealFormFixture />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    fireEvent.change(canvas.getByLabelText('Title'), { target: { value: 'Story Deal' } })
    fireEvent.change(canvas.getByLabelText('Amount'), { target: { value: '1999' } })
    await userEvent.click(canvas.getByRole('button', { name: 'Create deal' }))
    await expect(canvas.getByRole('row', { name: /Story Deal/ })).toBeVisible()
    await expect(canvas.getByText('19.99 USD')).toBeVisible()
  },
}

export const EmptyPipeline: Story = {
  render: () => <EmptyPipelineFixture />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    await expect(canvas.getByText('No deals yet')).toBeVisible()
    await expect(canvas.getByRole('button', { name: 'Create deal' })).toBeDisabled()
  },
}
