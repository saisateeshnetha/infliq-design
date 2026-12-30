/**
 * @module app/App.tsx
 * Root component: error boundary, routes and global pop-ups.
 */
import { AppErrorBoundary } from '@/components/common/ErrorBoundary';
import { AppModals } from './AppModals';
import { AppRoutes } from './AppRoutes';
import { useAppController } from './useAppController';

export default function App() {
  const app = useAppController();

  return (
    <AppErrorBoundary resetKeys={[app.nav.route]}>
      <AppRoutes app={app} />
      <AppModals app={app} />
    </AppErrorBoundary>
  );
}
