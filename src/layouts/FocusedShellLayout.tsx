import type { ReactNode } from 'react';
import { ArrowLeft, ShieldAlert } from 'lucide-react';
import { Link } from 'react-router-dom';
import { APP_ROUTES } from '@/lib/routes';

export interface FocusedShellLayoutProps {
  readonly title: string;
  readonly badgeText?: string;
  readonly backTo?: string;
  readonly backLabel?: string;
  readonly maxWidth?: '2xl' | '5xl';
  readonly children: ReactNode;
}

/**
 * High-contrast dark (#101B2D) shell foundation for Zero-Think Mode and Rescue Simulator.
 */
export function FocusedShellLayout({
  title,
  badgeText,
  backTo = APP_ROUTES.hub,
  backLabel = 'Exit to Readiness Hub',
  maxWidth = '2xl',
  children,
}: FocusedShellLayoutProps) {
  const widthClass = maxWidth === '5xl' ? 'max-w-5xl' : 'max-w-2xl';

  return (
    <div className="flex min-h-dvh flex-col bg-navy text-white">
      <header className="border-b border-navy-border px-4 py-3 sm:px-6">
        <div
          className={`mx-auto flex ${widthClass} items-center justify-between gap-3`}
        >
          <Link
            to={backTo}
            className="inline-flex min-h-11 items-center gap-2 rounded-[var(--radius-md)] px-2.5 text-sm font-medium text-secondary transition-[background-color,color,transform] duration-[var(--motion-duration-fast)] ease-[var(--motion-ease-standard)] hover:bg-navy-elevated hover:text-white active:scale-[0.98]"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span>{backLabel}</span>
          </Link>

          <div className="flex items-center gap-2">
            <ShieldAlert
              className="h-4 w-4 text-emergency-red"
              aria-hidden="true"
            />
            <span className="text-sm font-semibold tracking-tight">
              {title}
            </span>
          </div>

          {badgeText ? (
            <span className="rounded-full border border-info-blue/40 bg-info-blue/15 px-2.5 py-1 text-[11px] font-semibold tracking-wider text-white uppercase">
              {badgeText}
            </span>
          ) : (
            <span aria-hidden="true" />
          )}
        </div>
      </header>

      <main
        className={`mx-auto flex w-full ${widthClass} flex-1 flex-col justify-center px-4 py-8 sm:px-6`}
      >
        {children}
      </main>
    </div>
  );
}
