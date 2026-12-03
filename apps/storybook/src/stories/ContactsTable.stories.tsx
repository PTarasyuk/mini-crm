import { useState } from 'react'
import type { Meta, StoryObj } from '@storybook/react'
import { expect, userEvent, within } from '@storybook/test'
import { ContactsTable } from '../../../crm-monolith/src/ui/directory/ContactsTable'
import type { Contact } from '../../../crm-monolith/src/ui/directory/contact-api'

const companyId = '00000000-0000-4000-8000-000000000010'

function freshContacts(): Contact[] {
  return [
    {
      id: '00000000-0000-4000-8000-0000000000a1',
      companyId,
      fullName: 'Avery Example',
      phone: null,
      email: null,
      position: null,
      isPrimary: true,
    },
    {
      id: '00000000-0000-4000-8000-0000000000b2',
      companyId,
      fullName: 'Blair Example',
      phone: null,
      email: null,
      position: null,
      isPrimary: false,
    },
  ]
}

function SelectableContacts() {
  const [contacts, setContacts] = useState(freshContacts)
  return (
    <ContactsTable
      companyId={companyId}
      contacts={contacts}
      onSelectPrimary={contactId => {
        setContacts(current => current.map(contact => ({
          ...contact,
          isPrimary: contact.id === contactId,
        })))
      }}
    />
  )
}

const meta = {
  id: 'crm-contacts-table',
  component: ContactsTable,
  render: () => <SelectableContacts />,
} satisfies Meta<typeof ContactsTable>

export default meta
type Story = StoryObj<typeof meta>

export const KeyboardPrimarySelection: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const button = canvas.getByRole('button', { name: 'Set Blair Example as primary' })
    button.focus()
    await userEvent.keyboard('{Enter}')
    const blair = canvas.getByRole('row', { name: /Blair Example/ })
    const primary = within(blair).getByText('Primary')
    await expect(primary).toHaveFocus()
    await expect(canvas.getByRole('button', { name: 'Set Avery Example as primary' })).toBeVisible()
  },
}

export const PrimarySelectionSmoke: Story = {}
