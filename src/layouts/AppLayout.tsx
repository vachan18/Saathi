import { ShieldAlert, Wifi, WifiOff } from 'lucide-react';
import { Link, Outlet, useLocation } from 'react-router-dom';
import { useEmergency } from '@/app/EmergencyContext';
import { AppNavigation } from '@/components/navigation/AppNavigation';
import { Badge } from '@/components/ui/Badge';
import { APP_ROUTES } from '@/lib/routes';

export function AppLayout() {
  const { isOnline, activeIncident } = useEmergency();
  const location = useLocation();
  const isEmergencyActive =
    activeIncident?.status === 'active' ||
    activeIncident?.status === 'countdown';
  const shouldAnimateRoute = location.pathname !== APP_ROUTES.landing;
  return (
    <div className="flex min-h-dvh flex-col bg-background text-navy">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-[var(--radius-md)] focus:bg-navy focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-white"
      >
        Skip to main content
      </a>

      <header className="sticky top-0 z-20 border-b border-border-light/80 bg-white/90 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
          <Link
            to={APP_ROUTES.landing}
            className="flex items-center gap-2.5 rounded-[var(--radius-md)] py-1 pr-2 transition-opacity hover:opacity-90"
          >
            <span className="flex h-9 w-9 items-center justify-center rounded-[var(--radius-sm)] bg-navy text-white shadow-sm">
              <ShieldAlert
                className="h-5 w-5 text-emergency-red"
                aria-hidden="true"
              />
            </span>
            <span className="flex flex-col">
              <span className="text-base font-bold tracking-[-0.02em] text-navy leading-none">
                SAATHI 30
              </span>
              <span className="mt-0.5 text-[11px] font-medium text-secondary-accessible leading-none">
                Emergency Network
              </span>
            </span>
          </Link>

          <AppNavigation orientation="horizontal" />

          <div className="flex items-center gap-2">
            {isEmergencyActive ? (
              <Link
                to={APP_ROUTES.emergency}
                className="inline-flex min-h-9 items-center gap-1.5 rounded-full border border-emergency-red/40 bg-emergency-red px-3 py-1 text-xs font-semibold text-white shadow-sm transition-[background-color,transform] duration-[var(--motion-duration-fast)] ease-[var(--motion-ease-standard)] hover:bg-emergency-red-hover active:scale-[0.98]"
              >
                <ShieldAlert className="h-3.5 w-3.5" aria-hidden="true" />
                <span>SOS Active</span>
              </Link>
            ) : null}

            <Badge
              tone={isOnline ? 'success' : 'warning'}
              icon={
                isOnline ? (
                  <Wifi className="h-3.5 w-3.5" aria-hidden="true" />
                ) : (
                  <WifiOff className="h-3.5 w-3.5" aria-hidden="true" />
                )
              }
              className="hidden transition-colors duration-[var(--motion-duration-fast)] sm:inline-flex"
            >
              {isOnline ? 'Online' : 'Offline Mode'}
            </Badge>
          </div>
        </div>
      </header>

      <main
        id="main-content"
        tabIndex={-1}
        className="mx-auto w-full max-w-6xl flex-1 px-4 pt-6 pb-24 sm:px-6 md:pb-12"
      >
        <div
          key={location.pathname}
          className={shouldAnimateRoute ? 'animate-saathi-fade-up' : undefined}
        >
          <Outlet />
        </div>
      </main>

      <AppNavigation orientation="bottom" />
    </div>
  );
}
