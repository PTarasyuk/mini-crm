import { createRoot } from 'react-dom/client'
import { QueryClientProvider } from '@tanstack/react-query'
import { Link, Outlet, RouterProvider, createRootRoute, createRoute, createRouter } from '@tanstack/react-router'
import { SessionGuard } from '../src/ui/auth/SessionGuard'
import { queryClient } from '../src/ui/query/client'
import { HealthScreen } from '../src/ui/HealthScreen'
import { CompanyDirectory } from '../src/ui/directory/CompanyDirectory'
import { DealsBoard } from '../src/ui/deals/DealsBoard'
import { parseDealSearch } from '../src/ui/deals/deal-search'

const rootRoute = createRootRoute({
  component: function AppShell() {
    return (
      <>
        <nav>
          <Link to="/">Directory</Link>{' '}
          <Link to="/deals" search={{ order: 'updated', page: 1 }}>Deals</Link>
        </nav>
        <Outlet />
      </>
    )
  },
})

const indexRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/',
  component: function DirectoryPage() {
    return (
      <>
        <HealthScreen />
        <CompanyDirectory />
      </>
    )
  },
})

const dealsRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/deals',
  validateSearch: search => parseDealSearch(search),
  errorComponent: function InvalidDealSearch({ error }) {
    const message = error instanceof Error ? error.message : 'Invalid pipeline filters'
    return <p role="alert">{message}</p>
  },
  component: function DealsPage() {
    const search = dealsRoute.useSearch()
    const navigate = dealsRoute.useNavigate()
    return (
      <DealsBoard
        search={search}
        onSearchChange={next => {
          void navigate({ search: next })
        }}
      />
    )
  },
})

const routeTree = rootRoute.addChildren([indexRoute, dealsRoute])
const router = createRouter({ routeTree })

declare module '@tanstack/react-router' {
  interface Register {
    router: typeof router
  }
}

const container = document.getElementById('root')
if (!container) throw new Error('Missing root element')
createRoot(container).render(
  <QueryClientProvider client={queryClient}>
    <SessionGuard>
      <RouterProvider router={router} />
    </SessionGuard>
  </QueryClientProvider>,
)
