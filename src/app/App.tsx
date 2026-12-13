import { BrowserRouter } from 'react-router-dom';
import { QueryClientProvider } from '@tanstack/react-query';
import { AuthProvider } from '../shared/auth/AuthProvider';
import { queryClient } from '../shared/lib/queryClient';
import { RoutesApp } from './RoutesApp';
import { useSyncCatalogs } from '../shared/hooks/useSyncCatalogs';

function SyncWrapper({ children }: { children: React.ReactNode }) {
  useSyncCatalogs();
  return <>{children}</>;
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
    </QueryClientProvider>
  );
}
