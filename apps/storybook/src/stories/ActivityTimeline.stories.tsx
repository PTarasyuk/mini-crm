import { useState } from 'react'
import type { Meta, StoryObj } from '@storybook/react'
import { expect, userEvent, within } from '@storybook/test'
import { ActivityTimeline } from '../../../crm-monolith/src/ui/activities/ActivityTimeline'
import type { Activity } from '../../../crm-monolith/src/ui/activities/ActivityTimeline'

const eastId = '00000000-0000-4000-8000-0000000000e1'
const westId = '00000000-0000-4000-8000-0000000000e2'

function activity(
  id: string,
  companyId: string,
  type: Activity['type'],
  body: string,
  isCompleted = false,
): Activity {
  return {
    id,
    companyId,
    dealId: null,
    type,
    body,
    isCompleted,
    dueAt: null,
    createdAt: '2026-12-04T00:00:00.000Z',
  }
}

function TimelinePair() {
  const [east, setEast] = useState<Activity[]>([
    activity('00000000-0000-4000-8000-0000000000a1', eastId, 'NOTE', 'east note'),
    activity('00000000-0000-4000-8000-0000000000a2', eastId, 'CALL', 'east call'),
    activity('00000000-0000-4000-8000-0000000000a3', eastId, 'TASK', 'east task'),
    activity('00000000-0000-4000-8000-0000000000a4', eastId, 'SYSTEM', 'audit'),
  ])
  const [west] = useState<Activity[]>([
    activity('00000000-0000-4000-8000-0000000000b1', westId, 'TASK', 'west task'),
  ])
  const eastNeedsStep = east.some(item => item.type === 'TASK' && !item.isCompleted)
  const westNeedsStep = west.some(item => item.type === 'TASK' && !item.isCompleted)

  return (
    <>
      <section aria-label="Timeline East">
        <ActivityTimeline
          companyId={eastId}
          activities={east}
          needsNextStep={eastNeedsStep}
          onComplete={async activityId => {
            setEast(current => current.map(item => (
              item.id === activityId ? { ...item, isCompleted: true } : item
            )))
          }}
        />
      </section>
      <section aria-label="Timeline West">
        <ActivityTimeline
          companyId={westId}
          activities={west}
          needsNextStep={westNeedsStep}
        />
      </section>
    </>
  )
}

const meta = {
  id: 'crm-activity-timeline',
  component: ActivityTimeline,
  render: () => <TimelinePair />,
} satisfies Meta<typeof ActivityTimeline>

export default meta
type Story = StoryObj<typeof meta>

export const CompleteLastTask: Story = {
  args: { companyId: eastId },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const east = within(canvas.getByRole('region', { name: 'Timeline East' }))
    const west = within(canvas.getByRole('region', { name: 'Timeline West' }))
    await expect(east.getByText('NOTE: east note')).toBeVisible()
    await expect(east.getByText('CALL: east call')).toBeVisible()
    await expect(east.getByText(/SYSTEM: audit/)).toBeVisible()
    await expect(east.queryByRole('button', { name: 'Complete audit' })).toBeNull()
    await expect(east.getByText('Next step needed')).toBeVisible()
    await userEvent.click(east.getByRole('button', { name: 'Complete east task' }))
    await expect(east.getByText('No next action')).toBeVisible()
    await expect(west.getByText('Next step needed')).toBeVisible()
    await expect(west.getByRole('button', { name: 'Complete west task' })).toBeVisible()
  },
}
