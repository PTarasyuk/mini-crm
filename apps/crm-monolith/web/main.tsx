import { createRoot } from 'react-dom/client'
import { QueryClientProvider } from '@tanstack/react-query'
import { queryClient } from '../src/ui/query/client'
import { HealthScreen } from '../src/ui/HealthScreen'
import { CompanyDirectory } from '../src/ui/directory/CompanyDirectory'

const container = document.getElementById('root')
if (!container) throw new Error('Missing root element')
createRoot(container).render(
  <QueryClientProvider client={queryClient}>
    <HealthScreen />
    <CompanyDirectory />
  </QueryClientProvider>,
)
