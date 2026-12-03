import { lazy, Suspense, type ReactNode } from 'react';
import { LazyMotion, MotionConfig } from 'motion/react';
import { Route, Routes } from 'react-router-dom';
import {
  EmergencyProvider,
  useEmergency,
  type EmergencyDependencies,
} from '@/app/EmergencyContext';
import { LoadingState } from '@/components/feedback/StateViews';
import { AppLayout } from '@/layouts/AppLayout';
import { APP_ROUTES } from '@/lib/routes';
import { LandingPage } from '@/pages/LandingPage';

const loadMotionFeatures = () =>
  import('motion/react').then((mod) => mod.domAnimation);

function MotionSystemProvider({ children }: { readonly children: ReactNode }) {
  const { accessibility } = useEmergency();
  return (
    <LazyMotion features={loadMotionFeatures}>
      <MotionConfig
        reducedMotion={accessibility.reducedMotion ? 'always' : 'user'}
      >
        {children}
      </MotionConfig>
    </LazyMotion>
  );
}

const HomeHubPage = lazy(() =>
  import('@/pages/HomeHubPage').then((m) => ({ default: m.HomeHubPage }))
);
const PassportPage = lazy(() =>
  import('@/pages/PassportPage').then((m) => ({ default: m.PassportPage }))
);
const ContactsPage = lazy(() =>
  import('@/pages/ContactsPage').then((m) => ({ default: m.ContactsPage }))
);
const EmergencyDashboardPage = lazy(() =>
  import('@/pages/EmergencyDashboardPage').then((m) => ({
    default: m.EmergencyDashboardPage,
  }))
);
const SimulatorPage = lazy(() =>
  import('@/pages/SimulatorPage').then((m) => ({ default: m.SimulatorPage }))
);
const NotFoundPage = lazy(() =>
  import('@/pages/NotFoundPage').then((m) => ({ default: m.NotFoundPage }))
);

export interface AppRoutesProps {
  readonly emergencyDependencies?: EmergencyDependencies;
}

export function AppRoutes({ emergencyDependencies }: AppRoutesProps) {
  return (
    <EmergencyProvider dependencies={emergencyDependencies}>
      <MotionSystemProvider>
        <Suspense
          fallback={
            <div className="mx-auto flex min-h-[50dvh] max-w-md items-center justify-center p-6">
              <LoadingState label="Loading SAATHI 30…" />
            </div>
          }
        >
          <Routes>
            <Route element={<AppLayout />}>
              <Route path={APP_ROUTES.landing} element={<LandingPage />} />
              <Route path={APP_ROUTES.hub} element={<HomeHubPage />} />
              <Route path={APP_ROUTES.passport} element={<PassportPage />} />
              <Route path={APP_ROUTES.contacts} element={<ContactsPage />} />
              <Route path="*" element={<NotFoundPage />} />
            </Route>
            <Route
              path={APP_ROUTES.emergency}
              element={<EmergencyDashboardPage />}
            />
            <Route path={APP_ROUTES.simulator} element={<SimulatorPage />} />
          </Routes>
        </Suspense>
      </MotionSystemProvider>
    </EmergencyProvider>
  );
}
