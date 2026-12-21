import { useEffect, type ReactNode } from 'react';
import { BrowserRouter } from 'react-router-dom';
import { ToastStack } from '@common/components';
import { useAuthStore } from '@stores/authStore';

interface AppProvidersProps {
  children: ReactNode;
}

export function AppProviders({ children }: AppProvidersProps) {
  const refreshProfile = useAuthStore((s) => s.refreshProfile);

  useEffect(() => {
    refreshProfile();
  }, [refreshProfile]);

  return (
    <BrowserRouter>
      {children}
      <ToastStack />
    </BrowserRouter>
  );
}
