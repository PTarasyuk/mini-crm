# Feature F-0.2-01 Primary contact

A contact belongs to one existing company.
A company can have zero or one primary contact.
Selecting a contact clears the previous primary in the same transaction.
A contact from another company cannot change the selected primary.
Two concurrent requests leave at most one primary for that company.
