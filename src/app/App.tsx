import { IconContext } from '@phosphor-icons/react';
import { BrowserRouter } from 'react-router-dom';
import { AppRoutes } from '@/app/AppRoutes';
import { ErrorBoundary } from '@/components/feedback/ErrorBoundary';

const ICON_DEFAULTS = { weight: 'duotone', mirrored: false } as const;

export function App() {
  return (
    <ErrorBoundary>
      <IconContext.Provider value={ICON_DEFAULTS}>
        <BrowserRouter>
          <AppRoutes />
        </BrowserRouter>
      </IconContext.Provider>
    </ErrorBoundary>
  );
}
