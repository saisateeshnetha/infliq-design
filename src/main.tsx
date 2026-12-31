/**
 * @module main.tsx
 * Entry point: starts translations, Firebase and error reporting, then renders the app.
 */
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '@/lib/i18n';
import { initFirebase } from '@/lib/firebase';
import { initTelemetry, Sentry } from '@/lib/sentry';
import { AppProviders } from '@/app/AppProviders';
import App from '@/app/App';
import './index.css';

initTelemetry();
initFirebase();

// Very small phones (under 320px) show the 320px layout scaled to fit.
if (window.screen.width < 320) {
  document
    .querySelector('meta[name="viewport"]')
    ?.setAttribute('content', 'width=320, viewport-fit=cover');
}

if (typeof window !== 'undefined') {
  window.addEventListener('unhandledrejection', (event) => {
    Sentry.captureException(event.reason);
  });
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <AppProviders>
      <App />
    </AppProviders>
  </StrictMode>
);
