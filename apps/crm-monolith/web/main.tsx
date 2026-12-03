import { createRoot } from 'react-dom/client'
import { HealthScreen } from '../src/ui/HealthScreen'
import { CompanyDirectory } from '../src/ui/directory/CompanyDirectory'

const container = document.getElementById('root')
if (!container) throw new Error('Missing root element')
createRoot(container).render(
  <>
    <HealthScreen />
    <CompanyDirectory />
  </>,
)
