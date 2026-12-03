import { createRoot } from 'react-dom/client'
import { HealthScreen } from '../src/ui/HealthScreen'

const container = document.getElementById('root')
if (!container) throw new Error('Missing root element')
createRoot(container).render(<HealthScreen />)
