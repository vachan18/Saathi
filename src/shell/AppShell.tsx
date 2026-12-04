import { AnimatePresence, m, type Variants } from 'motion/react';
import { useEffect, useRef, useState } from 'react';
import {
  Navigate,
  useLocation,
  useNavigate,
  useOutlet,
} from 'react-router-dom';
import { CaretRight } from '@/ui/icons';
import { useEmergency } from '@/app/useEmergency';
import { useShake } from '@/features/device/useShake';
import { useImpactDetection } from '@/features/impact/useImpactDetection';
import { usePrefs } from '@/lib/prefs';
import { CountdownOverlay } from '@/screens/sos/CountdownOverlay';
import { ImpactOverlay } from '@/screens/sos/ImpactOverlay';
import { CheckInWatcher } from '@/features/checkin/CheckIn';
import { DrillOverlay } from '@/features/drill/DrillOverlay';
import { TabBar } from '@/shell/TabBar';
import { Toaster } from '@/ui/Toaster';
import { FakeCallOverlay } from '@/features/fakecall/FakeCall';
import { ShowLocationOverlay } from '@/features/safety/ShowLocation';
import { Pressable } from '@/ui/primitives';

const TAB_PATHS = ['/', '/nearby', '/safety', '/circle', '/medical'];
const depthOf = (path: string) => (TAB_PATHS.includes(path) ? 0 : 1);

type Dir = 'push' | 'pop' | 'tab-left' | 'tab-right' | 'tab';

/** iOS-style push/pop for deeper screens, a soft fade-through between tabs. */
const pageVariants: Variants = {
  enter: (dir: Dir) =>
    dir === 'push'
      ? { x: '100%', opacity: 1, scale: 1 }
      : dir === 'pop'
        ? { x: '-28%', opacity: 0.6, scale: 1 }
        : dir === 'tab-right'
          ? { x: 56, opacity: 0, scale: 1 }
          : dir === 'tab-left'
            ? { x: -56, opacity: 0, scale: 1 }
            : { opacity: 0, scale: 0.985, x: 0 },
  center: { x: 0, opacity: 1, scale: 1 },
  exit: (dir: Dir) =>
    dir === 'push'
      ? { x: '-28%', opacity: 0.5, scale: 1 }
      : dir === 'pop'
        ? { x: '100%', opacity: 1, scale: 1 }
        : dir === 'tab-right'
          ? { x: -40, opacity: 0, scale: 1 }
          : dir === 'tab-left'
            ? { x: 40, opacity: 0, scale: 1 }
            : { opacity: 0, scale: 1.01, x: 0 },
};

export function AppShell() {
  const { activeIncident, onboarding, triggerSos } = useEmergency();
  const prefs = usePrefs();
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const outlet = useOutlet();
  const status = activeIncident?.status ?? 'idle';
  const prevStatus = useRef(status);

  // Derive transition direction from the route change (React's
  // "adjust state while rendering" pattern — no refs read during render).
  const [nav, setNav] = useState<{ path: string; dir: Dir }>({
    path: pathname,
    dir: 'tab',
  });
  if (nav.path !== pathname) {
    const a = depthOf(nav.path);
    const b = depthOf(pathname);
    const ia = TAB_PATHS.indexOf(nav.path);
    const ib = TAB_PATHS.indexOf(pathname);
    setNav({
      path: pathname,
      dir:
        b > a
          ? 'push'
          : b < a
            ? 'pop'
            : ia >= 0 && ib >= 0
              ? ib > ia
                ? 'tab-right'
                : 'tab-left'
              : 'tab',
    });
  }
  const dir = nav.dir;

  // The moment SOS goes live, take the user to the live screen
  // (bystanders stay in their guided flow).
  useEffect(() => {
    if (
      prevStatus.current !== 'active' &&
      status === 'active' &&
      pathname !== '/help-someone'
    ) {
      void navigate('/sos');
    }
    prevStatus.current = status;
  }, [status, pathname, navigate]);

  useShake(prefs.shakeToSos && status === 'idle', () => {
    triggerSos({ bystanderMode: false });
  });
  useImpactDetection(prefs.crashDetection && status === 'idle');

  if (!onboarding.completed && !activeIncident) {
    return <Navigate to="/welcome" replace />;
  }

  const showReturn =
    status === 'active' && pathname !== '/sos' && pathname !== '/help-someone';

  return (
    <div className="relative h-full overflow-hidden bg-paper">
      <AnimatePresence mode="popLayout" initial={false} custom={dir}>
        <m.div
          key={pathname}
          className="absolute inset-0 bg-paper"
          custom={dir}
          variants={pageVariants}
          initial="enter"
          animate="center"
          exit="exit"
          transition={
            dir.startsWith('tab')
              ? { duration: 0.34, ease: [0.16, 1, 0.3, 1] }
              : { type: 'spring', stiffness: 320, damping: 36, mass: 0.9 }
          }
          style={{
            boxShadow: dir.startsWith('tab')
              ? undefined
              : '-20px 0 40px -20px rgb(0 0 0 / .25)',
          }}
        >
          {outlet}
        </m.div>
      </AnimatePresence>

      <AnimatePresence>
        {showReturn && (
          <m.div
            className={`absolute inset-x-4 z-50 ${TAB_PATHS.includes(pathname) ? 'bottom-[calc(var(--sab)+80px)]' : 'bottom-[calc(var(--sab)+12px)]'}`}
            initial={{ y: 80, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 80, opacity: 0 }}
            transition={{ type: 'spring', stiffness: 380, damping: 30 }}
          >
            <Pressable
              onClick={() => {
                void navigate('/sos');
              }}
              className="flex h-12 w-full items-center gap-3 rounded-full bg-sos px-4 text-[15px] font-semibold text-white shadow-float"
            >
              <span className="relative size-2.5 rounded-full bg-white">
                <span
                  className="absolute inset-0 rounded-full bg-white"
                  style={{ animation: 'var(--animate-pulse-dot)' }}
                />
              </span>
              SOS is live — help is coming
              <CaretRight className="ml-auto size-5" weight="bold" />
            </Pressable>
          </m.div>
        )}
      </AnimatePresence>

      {TAB_PATHS.includes(pathname) && <TabBar />}
      <CountdownOverlay />
      <ImpactOverlay />
      <CheckInWatcher />
      <Toaster />
      <FakeCallOverlay />
      <ShowLocationOverlay />
      <DrillOverlay />
    </div>
  );
}
