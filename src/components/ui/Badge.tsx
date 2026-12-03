import type { HTMLAttributes, ReactNode } from 'react';
import { cn } from '@/utils/cn';

export type BadgeTone =
  'navy' | 'emergency' | 'success' | 'warning' | 'info' | 'neutral';

export interface BadgeProps extends HTMLAttributes<HTMLSpanElement> {
  readonly tone?: BadgeTone;
  readonly icon?: ReactNode;
}

const TONE_CLASSES: Record<BadgeTone, string> = {
  navy: 'bg-navy text-white',
  emergency:
    'bg-emergency-red-tint text-emergency-red-hover border border-emergency-red/25',
  success:
    'bg-success-green-tint text-success-green-dark border border-success-green/25',
  warning:
    'bg-warning-amber-tint text-warning-amber border border-warning-amber/25',
  info: 'bg-info-blue-tint text-info-blue border border-info-blue/25',
  neutral: 'bg-background text-secondary-accessible border border-border-light',
};

export function Badge({
  tone = 'neutral',
  icon,
  className,
  children,
  ...props
}: BadgeProps) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[13px] font-medium leading-none',
        TONE_CLASSES[tone],
        className
      )}
      {...props}
    >
      {icon}
      <span>{children}</span>
    </span>
  );
}
