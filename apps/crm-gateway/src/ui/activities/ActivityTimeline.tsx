import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import { useQuery } from '@tanstack/react-query'
import { crmClient } from '@crm/contracts/http/client'
import type { components } from '@crm/contracts/http/openapi'
import { queryClient } from '../query/client'
import { activityQueryKey, companyNextStepQueryKey } from './timeline-keys'

export type Activity = components['schemas']['Activity']
type ActivityFilter = 'ALL' | Activity['type']
type EntryType = 'NOTE' | 'TASK'

export type ActivityDraft = {
  type: EntryType
  body: string
  dueAt: string
}

type ActivityTimelineProps = {
  companyId: string
  companyStatus?: 'ACTIVE' | 'ARCHIVED'
  activities?: Activity[]
  needsNextStep?: boolean
  onCreate?: (draft: ActivityDraft) => Promise<void>
  onComplete?: (activityId: string) => Promise<void>
}

const filters: ActivityFilter[] = ['ALL', 'NOTE', 'CALL', 'TASK', 'SYSTEM']

export function ActivityTimeline(props: ActivityTimelineProps) {
  if (props.activities) {
    return (
      <ActivityPanel
        companyId={props.companyId}
        activities={props.activities}
        needsNextStep={props.needsNextStep ?? false}
        onCreate={props.onCreate ?? (async () => undefined)}
        onComplete={props.onComplete ?? (async () => undefined)}
      />
    )
  }
  return <RemoteTimeline companyId={props.companyId} companyStatus={props.companyStatus} />
}

const AUDIT_POLLS = 5

function RemoteTimeline({
  companyId,
  companyStatus,
}: {
  companyId: string
  companyStatus?: 'ACTIVE' | 'ARCHIVED'
}) {
  const activities = useQuery({
    queryKey: activityQueryKey(companyId),
    queryFn: ({ signal }) => listActivities(companyId, signal),
    retry: false,
  })
  const nextStep = useQuery({
    queryKey: companyNextStepQueryKey(companyId),
    queryFn: ({ signal }) => loadNeedsNextStep(companyId, signal),
    retry: false,
  })
  const [polls, setPolls] = useState(0)
  useEffect(() => { setPolls(0) }, [companyId])
  const waitingForAudit = companyStatus === 'ARCHIVED'
    && !!activities.data
    && !activities.data.some(activity => activity.type === 'SYSTEM')
    && polls < AUDIT_POLLS
  useEffect(() => {
    if (!waitingForAudit) return undefined
    const timer = setTimeout(() => {
      void queryClient.invalidateQueries({ queryKey: activityQueryKey(companyId) })
      setPolls(count => count + 1)
    }, 400)
    return () => clearTimeout(timer)
  }, [waitingForAudit, companyId, polls])

  async function create(draft: ActivityDraft) {
    await createActivity(companyId, draft)
    await refreshCompany(companyId)
  }

  async function complete(activityId: string) {
    await completeActivity(activityId)
    await refreshCompany(companyId)
  }

  if (activities.isPending || nextStep.isPending) {
    return <p>{companyStatus === 'ARCHIVED' ? 'PENDING' : 'Loading activities'}</p>
  }
  if (activities.isError || nextStep.isError) return <p role="alert">Could not load activities</p>
  return (
    <>
      {waitingForAudit && <p>PENDING</p>}
      <ActivityPanel
        companyId={companyId}
        activities={activities.data}
        needsNextStep={nextStep.data}
        onCreate={create}
        onComplete={complete}
      />
    </>
  )
}

function ActivityPanel({
  companyId,
  activities,
  needsNextStep,
  onCreate,
  onComplete,
}: {
  companyId: string
  activities: Activity[]
  needsNextStep: boolean
  onCreate: (draft: ActivityDraft) => Promise<void>
  onComplete: (activityId: string) => Promise<void>
}) {
  const [filter, setFilter] = useState<ActivityFilter>('ALL')
  const [draft, setDraft] = useState<ActivityDraft>({ type: 'NOTE', body: '', dueAt: '' })
  const [error, setError] = useState('')
  const [pending, setPending] = useState(false)
  const visible = activities.filter(activity => filter === 'ALL' || activity.type === filter)

  useEffect(() => {
    setFilter('ALL')
    setDraft({ type: 'NOTE', body: '', dueAt: '' })
    setError('')
  }, [companyId])

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setPending(true)
    setError('')
    try {
      await onCreate(draft)
      setDraft({ type: 'NOTE', body: '', dueAt: '' })
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Could not save the activity')
    } finally {
      setPending(false)
    }
  }

  async function complete(activityId: string) {
    setError('')
    try {
      await onComplete(activityId)
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Could not complete the task')
    }
  }

  return (
    <section aria-labelledby={`timeline-heading-${companyId}`}>
      <h4 id={`timeline-heading-${companyId}`}>Timeline</h4>
      <p>{needsNextStep ? 'Next step needed' : 'No next action'}</p>
      <label>
        Activity type{' '}
        <select
          aria-label="Activity type"
          value={filter}
          onChange={event => setFilter(event.target.value as ActivityFilter)}
        >
          {filters.map(item => <option key={item} value={item}>{item}</option>)}
        </select>
      </label>
      {!visible.length && <p>No activities yet</p>}
      <ul>
        {visible.map(activity => (
          <li key={activity.id}>
            {activity.type}: {activity.body}
            {activity.type === 'TASK' && !activity.isCompleted && (
              <>
                {' '}
                <button type="button" onClick={() => { void complete(activity.id) }}>
                  Complete {activity.body}
                </button>
              </>
            )}
          </li>
        ))}
      </ul>
      <form onSubmit={event => { void submit(event) }}>
        <label>
          Entry type{' '}
          <select
            aria-label="Entry type"
            value={draft.type}
            onChange={event => setDraft({ ...draft, type: event.target.value as EntryType })}
          >
            <option value="NOTE">NOTE</option>
            <option value="TASK">TASK</option>
          </select>
        </label>{' '}
        <label htmlFor={`activity-body-${companyId}`}>Body</label>
        <input
          id={`activity-body-${companyId}`}
          required
          value={draft.body}
          onChange={event => setDraft({ ...draft, body: event.target.value })}
        />
        {draft.type === 'TASK' && (
          <>
            <label htmlFor={`activity-due-${companyId}`}>Due</label>
            <input
              id={`activity-due-${companyId}`}
              value={draft.dueAt}
              onChange={event => setDraft({ ...draft, dueAt: event.target.value })}
            />
          </>
        )}{' '}
        <button type="submit" disabled={pending}>Add activity</button>
      </form>
      {error && <p role="alert">{error}</p>}
    </section>
  )
}

async function refreshCompany(companyId: string) {
  await queryClient.invalidateQueries({ queryKey: activityQueryKey(companyId) })
  await queryClient.invalidateQueries({ queryKey: companyNextStepQueryKey(companyId) })
}

async function listActivities(companyId: string, signal: AbortSignal) {
  const result = await crmClient.GET('/api/activities', {
    params: { query: { companyId } },
    signal,
  })
  if (!result.response.ok || !result.data) throw new Error('Could not load activities')
  return result.data
}

async function loadNeedsNextStep(companyId: string, signal: AbortSignal) {
  const result = await crmClient.GET('/api/deals', { signal })
  if (!result.response.ok || !result.data) throw new Error('Could not load the next step')
  return result.data.some(deal => deal.companyId === companyId && deal.needsNextStep)
}

async function createActivity(companyId: string, draft: ActivityDraft) {
  const dueAt = utcDueAt(draft.dueAt)
  const result = await crmClient.POST('/api/activities', {
    body: {
      companyId,
      type: draft.type,
      body: draft.body.trim(),
      ...(dueAt ? { dueAt } : {}),
    },
  })
  if (!result.response.ok) {
    throw new Error(problemMessage(result.error, 'Could not save the activity'))
  }
}

async function completeActivity(activityId: string) {
  const result = await crmClient.POST('/api/activities/{activityId}/complete', {
    params: { path: { activityId } },
  })
  if (!result.response.ok) {
    throw new Error(problemMessage(result.error, 'Could not complete the task'))
  }
}

function utcDueAt(value: string) {
  const trimmed = value.trim()
  if (!trimmed) return undefined
  const parsed = new Date(trimmed)
  if (Number.isNaN(parsed.getTime())) return trimmed
  return parsed.toISOString()
}

function problemMessage(error: unknown, fallback: string) {
  if (error && typeof error === 'object' && 'message' in error && typeof error.message === 'string') {
    return error.message
  }
  return fallback
}
