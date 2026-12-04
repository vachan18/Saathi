import { lazy, Suspense, type ReactNode } from 'react';
import { LazyMotion, MotionConfig } from 'motion/react';
import { Navigate, Outlet, Route, Routes } from 'react-router-dom';
import {
  EmergencyProvider,
  type EmergencyDependencies,
} from '@/app/EmergencyContext';
import { useEmergency } from '@/app/useEmergency';
import { SaathiMark } from '@/brand/SaathiLogo';
import { RescueRuntimeProvider } from '@/features/rescue/RescueRuntime';
import {
  demoAwareConnectivityProvider,
  demoAwareGeolocationProvider,
} from '@/lib/adapters/demoAwareAdapters';
import { HomeScreen } from '@/screens/home/HomeScreen';
import { AppShell } from '@/shell/AppShell';
import { DeviceFrame } from '@/shell/DeviceFrame';

const loadMotionFeatures = () =>
  import('motion/react').then((mod) => mod.domMax);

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

const named = <K extends string>(
  loader: () => Promise<Record<K, () => React.JSX.Element>>,
  key: K
) => lazy(() => loader().then((m) => ({ default: m[key] })));

const LiveRescueScreen = named(
  () => import('@/screens/live/LiveRescueScreen'),
  'LiveRescueScreen'
);
const BystanderScreen = named(
  () => import('@/screens/bystander/BystanderScreen'),
  'BystanderScreen'
);
const NearbyScreen = named(
  () => import('@/screens/nearby/NearbyScreen'),
  'NearbyScreen'
);
const CircleScreen = named(
  () => import('@/screens/circle/CircleScreen'),
  'CircleScreen'
);
const MedicalIdScreen = named(
  () => import('@/screens/medical/MedicalIdScreen'),
  'MedicalIdScreen'
);
const OnboardingScreen = named(
  () => import('@/screens/onboarding/OnboardingScreen'),
  'OnboardingScreen'
);
const FamilyScreen = named(
  () => import('@/screens/family/FamilyScreen'),
  'FamilyScreen'
);
const SafetyScreen = named(
  () => import('@/screens/safety/SafetyScreen'),
  'SafetyScreen'
);
const LockScreen = named(
  () => import('@/screens/lock/LockScreen'),
  'LockScreen'
);
const DemoStage = named(() => import('@/screens/demo/DemoStage'), 'DemoStage');

function Loading() {
  return (
    <div
      className="grid h-full place-items-center bg-paper text-sos"
      role="status"
      aria-label="Loading Saathi"
    >
      <SaathiMark size={44} animate />
    </div>
  );
}

function Framed() {
  return (
    <DeviceFrame>
      <Suspense fallback={<Loading />}>
        <Outlet />
      </Suspense>
    </DeviceFrame>
  );
}

const DEFAULT_DEPENDENCIES: EmergencyDependencies = {
  geolocationProvider: demoAwareGeolocationProvider,
  connectivityProvider: demoAwareConnectivityProvider,
};

export interface AppRoutesProps {
  readonly emergencyDependencies?: EmergencyDependencies;
}

export function AppRoutes({ emergencyDependencies }: AppRoutesProps) {
  return (
    <EmergencyProvider
      dependencies={{ ...DEFAULT_DEPENDENCIES, ...emergencyDependencies }}
    >
      <RescueRuntimeProvider>
        <MotionSystemProvider>
          <Routes>
            <Route
              path="/demo"
              element={
                <Suspense fallback={<Loading />}>
                  <DemoStage />
                </Suspense>
              }
            />
            <Route element={<Framed />}>
              <Route path="/welcome" element={<OnboardingScreen />} />
              <Route path="/family" element={<FamilyScreen />} />
              <Route path="/lock" element={<LockScreen />} />
              <Route element={<AppShell />}>
                <Route index element={<HomeScreen />} />
                <Route path="/nearby" element={<NearbyScreen />} />
                <Route path="/safety" element={<SafetyScreen />} />
                <Route path="/circle" element={<CircleScreen />} />
                <Route path="/medical" element={<MedicalIdScreen />} />
                <Route path="/sos" element={<LiveRescueScreen />} />
                <Route path="/help-someone" element={<BystanderScreen />} />
                <Route path="*" element={<Navigate to="/" replace />} />
              </Route>
            </Route>
          </Routes>
        </MotionSystemProvider>
      </RescueRuntimeProvider>
    </EmergencyProvider>
  );
}
