import type { HTMLAttributes } from 'react';
import { cn } from '@/utils/cn';

export type CardSurface = 'light' | 'dark';

export interface CardProps extends HTMLAttributes<HTMLDivElement> {
  readonly surface?: CardSurface;
  readonly padding?: 'compact' | 'standard';
}

export function Card({
  surface = 'light',
  padding = 'standard',
  className,
  children,
  ...props
}: CardProps) {
  return (
    <div
      className={cn(
        'rounded-[var(--radius-lg)] transition-colors duration-[var(--motion-duration-fast)] ease-[var(--motion-ease-standard)]',
        surface === 'light'
          ? 'border border-border-light bg-white text-navy shadow-card'
          : 'border border-navy-border bg-navy-elevated text-white shadow-card',
        padding === 'compact' ? 'p-4' : 'p-6',
        className
      )}
      {...props}
    >
      {children}
    </div>
  );
}
