import { Toasts } from './components/UI'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { isHttpStatus } from './api/errors.ts'
import { AuthProvider } from './features/auth/context/AuthProvider.tsx'
import { AppRouter } from './routes/AppRouter.tsx'

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 1000 * 60 * 5,
      refetchOnWindowFocus: false,
      retry: (failureCount, error) => {
        if (
          isHttpStatus(error, 401) ||
          isHttpStatus(error, 403) ||
          isHttpStatus(error, 404) ||
          isHttpStatus(error, 429)
        ) {
          return false
        }
        return failureCount < 1
      },
    },
    mutations: {
      retry: false,
    },
  },
})

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <AppRouter />
        <Toasts />
      </AuthProvider>
    </QueryClientProvider>
  )
}

export default App
