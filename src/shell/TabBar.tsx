import { m } from 'motion/react';
import { NavLink, useLocation } from 'react-router-dom';
import {
  Heartbeat,
  House,
  MapPin,
  ShieldCheck,
  Users,
  type IconType,
} from '@/ui/icons';
import { useEmergency } from '@/app/useEmergency';
import { translate, type CopyKey } from '@/lib/copy';
import { haptic } from '@/ui/motion';
import { cn } from '@/utils/cn';

const TABS: readonly { path: string; key: CopyKey; Icon: IconType }[] = [
  { path: '/', key: 'tabHome', Icon: House },
  { path: '/nearby', key: 'tabNearby', Icon: MapPin },
  { path: '/safety', key: 'tabSafety', Icon: ShieldCheck },
  { path: '/circle', key: 'tabCircle', Icon: Users },
  { path: '/medical', key: 'tabMedical', Icon: Heartbeat },
];

/** Bottom tab bar: always visible, labelled, in the thumb zone. */
export function TabBar() {
  const { pathname } = useLocation();
  const { onboarding } = useEmergency();
  return (
    <nav
      aria-label="Primary"
      className="absolute inset-x-0 bottom-0 z-40 border-t border-line bg-surface/95 px-1.5 pt-1.5 pb-[calc(var(--sab)+4px)] backdrop-blur-xl"
    >
      <ul className="grid grid-cols-5">
        {TABS.map(({ path, key, Icon }) => {
          const active =
            path === '/' ? pathname === '/' : pathname.startsWith(path);
          return (
            <li key={path} className="min-w-0">
              <NavLink
                to={path}
                onClick={() => {
                  haptic(6);
                }}
                className="flex min-w-0 flex-col items-center gap-1 rounded-2xl pt-1 pb-0.5"
                aria-current={active ? 'page' : undefined}
              >
                <span className="relative grid h-8 w-14 place-items-center">
                  {active && (
                    <m.span
                      layoutId="tab-pill"
                      className="absolute inset-0 rounded-full bg-ink"
                      transition={{
                        type: 'spring',
                        stiffness: 500,
                        damping: 36,
                      }}
                    />
                  )}
                  <m.span
                    key={active ? 'on' : 'off'}
                    className="relative"
                    initial={active ? { scale: 0.6, y: 3 } : false}
                    animate={{ scale: 1, y: 0 }}
                    transition={{ type: 'spring', stiffness: 600, damping: 15 }}
                  >
                    <Icon
                      className={cn(
                        'size-[22px]',
                        active ? 'text-yellow' : 'text-ink-3'
                      )}
                      weight={active ? 'fill' : 'regular'}
                    />
                  </m.span>
                </span>
                <span
                  className={cn(
                    'line-clamp-2 max-w-full px-0.5 text-center text-[12px] leading-[1.15]',
                    active ? 'font-bold text-ink' : 'font-semibold text-ink-3'
                  )}
                >
                  {translate(onboarding.language, key)}
                </span>
              </NavLink>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
