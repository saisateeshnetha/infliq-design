/**
 * @module app/AppProviders.tsx
 * App-wide providers: error boundary, Redux store, router and toast messages.
 */
import type { ReactNode } from 'react';
import { Provider } from 'react-redux';
import { BrowserRouter } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { AppErrorBoundary } from '@/components/common/ErrorBoundary';
import { store } from '@/store';

export function AppProviders({ children }: { children: ReactNode }) {
  return (
    <AppErrorBoundary>
      <Provider store={store}>
        <BrowserRouter>{children}</BrowserRouter>
        <Toaster
          position="bottom-center"
          gutter={8}
          containerStyle={{ bottom: 24 }}
          toastOptions={{
            duration: 2200,
            style: {
              borderRadius: '9999px',
              background: 'rgba(24, 24, 27, 0.94)',
              backdropFilter: 'blur(12px)',
              color: '#ffffff',
              border: '1px solid rgba(255, 255, 255, 0.12)',
              boxShadow: '0 10px 30px rgba(0, 0, 0, 0.28)',
              padding: '10px 18px',
              fontSize: '13px',
              fontWeight: 500,
              maxWidth: '420px',
            },
            success: {
              iconTheme: {
                primary: '#22c55e',
                secondary: '#18181b',
              },
            },
            error: {
              iconTheme: {
                primary: '#fb7185',
                secondary: '#18181b',
              },
            },
          }}
        />
      </Provider>
    </AppErrorBoundary>
  );
}
