import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import { CompanyError, loadCompanies, saveCompany } from './company-api'
import type { Company, CompanyDraft } from './company-api'

const emptyDraft: CompanyDraft = { name: '', taxId: '', city: '' }

export function CompanyDirectory() {
  const [companies, setCompanies] = useState<Company[]>([])
  const [editing, setEditing] = useState<string | null>(null)
  const [draft, setDraft] = useState(emptyDraft)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [conflict, setConflict] = useState(false)
  const [message, setMessage] = useState('')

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
    try {
      await saveCompany(draft, editing)
      setCompanies(await loadCompanies())
      setDraft(emptyDraft)
      setEditing(null)
      setMessage('Company saved')
    } catch (error) {
      if (error instanceof CompanyError && error.status === 409) setConflict(true)
      else setMessage('Could not save or reload the company')
    } finally {
      setSaving(false)
    }
  }

  return (
    <section aria-labelledby="companies-heading">
      <h2 id="companies-heading">Companies</h2>
      {loading && <p>Loading companies</p>}
      {!loading && !companies.length && <p>No companies yet</p>}
      <ul>
        {companies.map(company => (
          <li key={company.id}>
            {company.name} <button disabled={saving} onClick={() => edit(company)}>Edit</button>
          </li>
        ))}
      </ul>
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
      <p role="status">{message}</p>
    </section>
  )
}
