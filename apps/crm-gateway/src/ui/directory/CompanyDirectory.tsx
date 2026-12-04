import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import { AccessNotice } from '../auth/SignInScreen'
import { CompanyError, loadCompanies, saveCompany } from './company-api'
import type { Company, CompanyDraft } from './company-api'
import { ActivityTimeline } from '../activities/ActivityTimeline'
import { ContactsTable } from './ContactsTable'

const emptyDraft: CompanyDraft = { name: '', taxId: '', city: '' }

export function CompanyDirectory() {
  const [companies, setCompanies] = useState<Company[]>([])
  const [editing, setEditing] = useState<string | null>(null)
  const [draft, setDraft] = useState(emptyDraft)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [conflict, setConflict] = useState(false)
  const [message, setMessage] = useState('')
  const [access, setAccess] = useState<401 | 403 | null>(null)
  const [selectedId, setSelectedId] = useState<string | null>(null)

  useEffect(() => {
    const controller = new AbortController()
    loadCompanies(controller.signal)
      .then(setCompanies)
      .catch(() => {
        if (!controller.signal.aborted) setMessage('Could not load companies')
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false)
      })
    return () => controller.abort()
  }, [])

  function edit(company: Company) {
    setEditing(company.id)
    setDraft({ name: company.name, taxId: company.taxId ?? '', city: company.city ?? '' })
    setConflict(false)
    setMessage('')
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setSaving(true)
    setConflict(false)
    setMessage('')
    setAccess(null)
    try {
      await saveCompany(draft, editing)
      setCompanies(await loadCompanies())
      setDraft(emptyDraft)
      setEditing(null)
      setMessage('Company saved')
    } catch (error) {
      if (error instanceof CompanyError && error.status === 409) setConflict(true)
      else if (error instanceof CompanyError && (error.status === 401 || error.status === 403)) {
        setAccess(error.status)
      } else setMessage('Could not save or reload the company')
    } finally {
      setSaving(false)
    }
  }

  const selected = companies.find(company => company.id === selectedId) ?? null

  return (
    <section aria-labelledby="companies-heading">
      <h2 id="companies-heading">Companies</h2>
      {loading && <p>Loading companies</p>}
      {!loading && !companies.length && <p>No companies yet</p>}
      <ul>
        {companies.map(company => (
          <li key={company.id}>
            {company.name}{' '}
            <button type="button" disabled={saving} onClick={() => edit(company)}>Edit</button>{' '}
            <button type="button" onClick={() => setSelectedId(company.id)}>Show contacts</button>
          </li>
        ))}
      </ul>
      {selected && (
        <section aria-labelledby="company-details-heading">
          <h3 id="company-details-heading">{selected.name}</h3>
          <p>Tax ID: {selected.taxId ?? 'None'}</p>
          <p>City: {selected.city ?? 'None'}</p>
          <ContactsTable companyId={selected.id} />
          <ActivityTimeline companyId={selected.id} companyStatus={selected.status} />
        </section>
      )}
      <form onSubmit={submit}>
        <label htmlFor="company-name">Name</label>
        <input id="company-name" required value={draft.name}
          onChange={e => setDraft({ ...draft, name: e.target.value })} />
        <label htmlFor="company-tax">Tax ID</label>
        <input id="company-tax" value={draft.taxId} aria-invalid={conflict}
          aria-describedby={conflict ? 'company-tax-error' : undefined}
          onChange={e => { setDraft({ ...draft, taxId: e.target.value }); setConflict(false) }} />
        {conflict && <p id="company-tax-error" role="alert">Tax ID already exists</p>}
        <label htmlFor="company-city">City</label>
        <input id="company-city" value={draft.city}
          onChange={e => setDraft({ ...draft, city: e.target.value })} />
        <button disabled={saving}>{editing ? 'Save changes' : 'Add company'}</button>
      </form>
      {access && <AccessNotice status={access} />}
      <p role="status">{message}</p>
    </section>
  )
}
