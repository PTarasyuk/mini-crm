import { useState } from 'react'

export function HealthScreen() {
  const [status, setStatus] = useState('Ready')
  const [pending, setPending] = useState(false)

  async function check() {
    setPending(true)
    setStatus('Checking…')
    try {
      const response = await fetch('/api/health/live')
      if (!response.ok) throw new Error('Request failed')
      const body: unknown = await response.json()
      if (typeof body !== 'object' || body === null ||
          !('ok' in body) || body.ok !== true) {
        throw new Error('Unexpected response')
      }
      setStatus('Worker is responding')
    } catch {
      setStatus('Connection failed. Try again.')
    } finally {
      setPending(false)
    }
  }

  return (
    <main>
      <h1>Mini CRM</h1>
      <button onClick={check} disabled={pending}>Check connection</button>
      <p role="status">{status}</p>
    </main>
  )
}
