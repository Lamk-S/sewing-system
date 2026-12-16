import { BrowserRouter } from 'react-router-dom';
import { QueryClientProvider } from '@tanstack/react-query';
import { Toaster } from 'sonner';
import { AuthProvider } from '../shared/auth/AuthProvider';
import { useAuth } from '../shared/auth/useAuth';
import { queryClient } from '../shared/lib/queryClient';
import { RoutesApp } from './RoutesApp';
import { useSyncCatalogs } from '../shared/hooks/useSyncCatalogs';

function SyncRunner() {
  useSyncCatalogs();
  return null;
}

function SyncWrapper({ children }: { children: React.ReactNode }) {
  const { user } = useAuth();
  return (
    <>
      {user ? <SyncRunner key={user.id} /> : null}
      {children}
    </>
  );
}

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <AuthProvider>
          <SyncWrapper>
            <RoutesApp />
          </SyncWrapper>
        </AuthProvider>
      </BrowserRouter>
      <Toaster position="top-center" richColors closeButton />
    </QueryClientProvider>
  );
}