export type Contact = {
  id: string
  companyId: string
  fullName: string
  phone: string | null
  email: string | null
  position: string | null
  isPrimary: boolean
}

export class ContactError extends Error {
  constructor(public readonly status: number) {
    super('Contact request failed')
  }
}

function contactsPath(companyId: string) {
  return '/api/directory/companies/' + encodeURIComponent(companyId) + '/contacts'
}

export async function loadContacts(companyId: string, signal?: AbortSignal): Promise<Contact[]> {
  const response = await fetch(contactsPath(companyId), { signal })
  if (!response.ok) throw new ContactError(response.status)
  return response.json()
}

export async function selectPrimaryContact(companyId: string, contactId: string, signal?: AbortSignal) {
  const response = await fetch(
    contactsPath(companyId) + '/' + encodeURIComponent(contactId) + '/primary',
    { method: 'PATCH', signal },
  )
  if (!response.ok) throw new ContactError(response.status)
  return response.json() as Promise<Contact>
}
