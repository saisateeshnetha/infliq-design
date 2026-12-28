/**
 * @module main.tsx
 * Application entry point configuring Redux, React Query, Router, i18n, telemetry, and global error handling.
 */
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import { Provider } from 'react-redux';
import { QueryClientProvider } from '@tanstack/react-query';
import { Toaster } from 'react-hot-toast';
import './lib/i18n';
import { initFirebase } from './lib/firebase';
import { queryClient } from './lib/queryClient';
import { initTelemetry, Sentry } from './lib/sentry';
import { AppErrorBoundary } from './views/components/common/ErrorBoundary';
import { store } from './store';
import './index.css';
import App from './App';

initTelemetry();
initFirebase();

if (typeof window !== 'undefined') {
  window.addEventListener('unhandledrejection', (event) => {
    Sentry.captureException(event.reason);
  });
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <AppErrorBoundary>
      <Provider store={store}>
        <QueryClientProvider client={queryClient}>
          <BrowserRouter>
            <App />
          </BrowserRouter>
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
        </QueryClientProvider>
      </Provider>
    </AppErrorBoundary>
  </StrictMode>
);
