import { useEffect, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { loadContacts, selectPrimaryContact } from './contact-api'
import type { Contact } from './contact-api'
import { queryClient } from '../query/client'
import { contactQueryKey } from '../query/directory-keys'

const pageSize = 10

type ContactsTableProps = {
  companyId: string
  contacts?: Contact[]
  onSelectPrimary?: (contactId: string) => void
}

export function ContactsTable(props: ContactsTableProps) {
  if (props.contacts) {
    return (
      <ContactList
        companyId={props.companyId}
        contacts={props.contacts}
        onSelectPrimary={props.onSelectPrimary ?? (() => undefined)}
      />
    )
  }
  return <RemoteContacts companyId={props.companyId} />
}

function RemoteContacts({ companyId }: { companyId: string }) {
  const query = useQuery({
    queryKey: contactQueryKey(companyId),
    queryFn: ({ signal }) => loadContacts(companyId, signal),
    retry: false,
  })

  async function choose(contactId: string) {
    await selectPrimaryContact(companyId, contactId)
    await queryClient.invalidateQueries({ queryKey: contactQueryKey(companyId) })
  }

  if (query.isPending) return <p>Loading contacts</p>
  if (query.isError) return <p role="alert">Could not load contacts</p>
  return (
    <ContactList
      companyId={companyId}
      contacts={query.data}
      onSelectPrimary={contactId => { void choose(contactId) }}
    />
  )
}

function ContactList({
  companyId,
  contacts,
  onSelectPrimary,
}: {
  companyId: string
  contacts: Contact[]
  onSelectPrimary: (contactId: string) => void
}) {
  const [page, setPage] = useState(0)
  const [pendingId, setPendingId] = useState<string | null>(null)
  const pageCount = Math.max(1, Math.ceil(contacts.length / pageSize))
  const currentPage = Math.min(page, pageCount - 1)
  const visible = contacts.slice(currentPage * pageSize, currentPage * pageSize + pageSize)

  useEffect(() => {
    setPage(0)
    setPendingId(null)
  }, [companyId])

  function choose(contactId: string) {
    setPendingId(contactId)
    onSelectPrimary(contactId)
  }

  return (
    <div>
      {!contacts.length && <p>No contacts yet</p>}
      {contacts.length > 0 && (
        <table>
          <caption>Contacts</caption>
          <thead>
            <tr>
              <th scope="col">Name</th>
              <th scope="col">Status</th>
            </tr>
          </thead>
          <tbody>
            {visible.map(contact => (
              <tr key={contact.id}>
                <td>{contact.fullName}</td>
                <td>
                  {contact.isPrimary
                    ? <span tabIndex={-1} ref={node => {
                      if (node && pendingId === contact.id) node.focus()
                    }}>Primary</span>
                    : (
                      <button type="button" onClick={() => choose(contact.id)}>
                        Set {contact.fullName} as primary
                      </button>
                    )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
      {pageCount > 1 && (
        <nav aria-label="Contact pages">
          <button type="button" disabled={currentPage === 0} onClick={() => setPage(currentPage - 1)}>
            Previous contacts
          </button>
          <span>Page {currentPage + 1} of {pageCount}</span>
          <button type="button" disabled={currentPage === pageCount - 1} onClick={() => setPage(currentPage + 1)}>
            Next contacts
          </button>
        </nav>
      )}
    </div>
  )
}
