import { ShieldAlert, Wifi, WifiOff } from 'lucide-react';
import { Link, Outlet } from 'react-router-dom';
import { useEmergency } from '@/app/EmergencyContext';
import { AppNavigation } from '@/components/navigation/AppNavigation';
import { Badge } from '@/components/ui/Badge';
import { APP_ROUTES } from '@/lib/routes';

export function AppLayout() {
  const { isOnline } = useEmergency();
  return (
    <div className="flex min-h-dvh flex-col bg-background text-navy">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-[var(--radius-md)] focus:bg-navy focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-white"
      >
        Skip to main content
      </a>

      <header className="sticky top-0 z-20 border-b border-border-light bg-white/95 backdrop-blur-sm">
        <div className="mx-auto flex h-16 max-w-5xl items-center justify-between gap-4 px-4 sm:px-6">
          <Link
            to={APP_ROUTES.landing}
            className="flex items-center gap-2.5 rounded-[var(--radius-md)] py-1 pr-2"
          >
            <span className="flex h-9 w-9 items-center justify-center rounded-[var(--radius-sm)] bg-navy text-white">
              <ShieldAlert
                className="h-5 w-5 text-emergency-red"
                aria-hidden="true"
              />
            </span>
            <span className="flex flex-col">
              <span className="text-base font-bold tracking-tight text-navy leading-none">
                SAATHI 30
              </span>
              <span className="mt-0.5 text-[11px] font-medium text-secondary-accessible leading-none">
                Network of Help
              </span>
            </span>
          </Link>

          <AppNavigation orientation="horizontal" />

          <Badge
            tone={isOnline ? 'success' : 'warning'}
            icon={
              isOnline ? (
                <Wifi className="h-3.5 w-3.5" aria-hidden="true" />
              ) : (
                <WifiOff className="h-3.5 w-3.5" aria-hidden="true" />
              )
            }
            className="hidden sm:inline-flex"
          >
            {isOnline ? 'Online • Ready' : 'Offline Mode'}
          </Badge>
        </div>
      </header>

      <main
        id="main-content"
        tabIndex={-1}
        className="mx-auto w-full max-w-5xl flex-1 px-4 pt-6 pb-24 sm:px-6 md:pb-10"
      >
        <Outlet />
      </main>

      <AppNavigation orientation="bottom" />
    </div>
  );
}
