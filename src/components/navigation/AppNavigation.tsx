import { Activity, FileHeart, PlayCircle, Users } from 'lucide-react';
import { NavLink } from 'react-router-dom';
import { PRIMARY_NAV_ITEMS } from '@/lib/routes';
import type { ScreenId } from '@/types/navigation';
import { cn } from '@/utils/cn';

const NAV_ICONS: Record<ScreenId, typeof Activity> = {
  'S-01': Activity,
  'S-02': Activity,
  'S-03': Activity,
  'S-04': Activity,
  'S-05': Activity,
  'S-06': Activity,
  'S-07': Activity,
  'S-08': FileHeart,
  'S-09': Users,
  'S-10': Activity,
  'S-11': Activity,
  'S-12': PlayCircle,
};

export interface AppNavigationProps {
  readonly orientation: 'horizontal' | 'bottom';
}

export function AppNavigation({ orientation }: AppNavigationProps) {
  if (orientation === 'bottom') {
    return (
      <nav
        aria-label="Primary mobile navigation"
        className="fixed inset-x-0 bottom-0 z-30 border-t border-border-light bg-white/95 backdrop-blur-sm md:hidden"
      >
        <ul className="mx-auto grid max-w-lg grid-cols-4">
          {PRIMARY_NAV_ITEMS.map((item) => {
            const Icon = NAV_ICONS[item.screenId];
            return (
              <li key={item.path}>
                <NavLink
                  to={item.path}
                  className={({ isActive }) =>
                    cn(
                      'relative flex min-h-14 flex-col items-center justify-center gap-1 px-2 py-1.5 text-xs font-medium transition-[color,transform] duration-[var(--motion-duration-fast)] ease-[var(--motion-ease-standard)] active:scale-[0.97]',
                      isActive
                        ? 'text-navy font-semibold'
                        : 'text-secondary-accessible hover:text-navy'
                    )
                  }
                >
                  {({ isActive }) => (
                    <>
                      <span
                        aria-hidden="true"
                        className={cn(
                          'absolute top-0 h-0.5 w-8 rounded-full bg-emergency-red transition-[transform,opacity] duration-[var(--motion-duration-fast)] ease-[var(--motion-ease-standard)]',
                          isActive
                            ? 'scale-x-100 opacity-100'
                            : 'scale-x-0 opacity-0'
                        )}
                      />
                      <Icon
                        className={cn(
                          'h-5 w-5 transition-colors duration-[var(--motion-duration-fast)]',
                          isActive ? 'text-emergency-red' : 'text-current'
                        )}
                        aria-hidden="true"
                      />
                      <span>{item.label}</span>
                    </>
                  )}
                </NavLink>
              </li>
            );
          })}
        </ul>
      </nav>
    );
  }

  return (
    <nav
      aria-label="Primary navigation"
      className="hidden items-center gap-1 md:flex"
    >
      {PRIMARY_NAV_ITEMS.map((item) => {
        const Icon = NAV_ICONS[item.screenId];
        return (
          <NavLink
            key={item.path}
            to={item.path}
            className={({ isActive }) =>
              cn(
                'inline-flex min-h-11 items-center gap-2 rounded-[var(--radius-md)] px-3.5 py-2 text-sm font-medium transition-[background-color,color,transform] duration-[var(--motion-duration-fast)] ease-[var(--motion-ease-standard)] active:scale-[0.98]',
                isActive
                  ? 'bg-navy text-white'
                  : 'text-secondary-accessible hover:bg-background hover:text-navy'
              )
            }
          >
            <Icon className="h-4 w-4" aria-hidden="true" />
            <span>{item.label}</span>
          </NavLink>
        );
      })}
    </nav>
  );
}
