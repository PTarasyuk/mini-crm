export type Company = {
  id: string
  name: string
  taxId: string | null
  city: string | null
  status?: 'ACTIVE' | 'ARCHIVED'
}

export type CompanyDraft = { name: string; taxId: string; city: string }
const base = '/api/directory/companies'

export class CompanyError extends Error {
  constructor(public readonly status: number) {
    super('Company request failed')
  }
}

export async function loadCompanies(signal?: AbortSignal): Promise<Company[]> {
  const response = await fetch(base, { signal, credentials: 'same-origin' })
  if (!response.ok) throw new CompanyError(response.status)
  return response.json()
}

export async function saveCompany(data: CompanyDraft, id: string | null) {
  const response = await fetch(id ? base + '/' + encodeURIComponent(id) : base, {
    method: id ? 'PATCH' : 'POST',
    credentials: 'same-origin',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(data),
  })
  if (!response.ok) throw new CompanyError(response.status)
}
