import { BrowserRouter } from 'react-router-dom'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { Toaster } from 'sonner'
import { AuthProvider, useAuth } from '../shared/auth/AuthProvider'
import RoutesApp from './RoutesApp'
import { AppSkeleton } from '../shared/components/ui/AppSkeleton'

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      networkMode: 'offlineFirst',
      refetchOnWindowFocus: false,
      refetchOnReconnect: false,
      refetchOnMount: false,
      staleTime: 1000 * 60 * 5,
      gcTime: 1000 * 60 * 30,
      retry: 1,
    },
    mutations: {
      networkMode: 'offlineFirst',
      retry: 1,
    },
  },
})

function AppShell() {
  const { isAuthLoading } = useAuth()
  if (isAuthLoading) {
    return <AppSkeleton />
  }
  return <RoutesApp />
}

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <AuthProvider>
          <AppShell />
          <Toaster
            position="top-right"
            richColors
            expand
            visibleToasts={4}
            closeButton
            duration={4000}
            toastOptions={{
              className: 'text-sm font-medium border border-slate-200 shadow-lg',
            }}
          />
        </AuthProvider>
      </BrowserRouter>
    </QueryClientProvider>
  )
}
