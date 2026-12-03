import type { ReactNode } from 'react';
import { AlertCircle, Inbox, Loader2, RefreshCw } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { cn } from '@/utils/cn';

export interface LoadingStateProps {
  readonly label?: string;
  readonly description?: string;
  readonly className?: string;
}

export function LoadingState({
  label = 'Loading…',
  description,
  className,
}: LoadingStateProps) {
  return (
    <Card
      role="status"
      aria-live="polite"
      className={cn(
        'flex flex-col items-center justify-center text-center',
        className
      )}
    >
      <Loader2 className="h-8 w-8 animate-spin text-navy" aria-hidden="true" />
      <p className="mt-3 text-base font-semibold text-navy">{label}</p>
      {description ? (
        <p className="mt-1 text-sm text-secondary-accessible">{description}</p>
      ) : null}
    </Card>
  );
}

export interface ErrorStateProps {
  readonly title?: string;
  readonly description: string;
  readonly onRetry?: () => void;
  readonly retryLabel?: string;
  readonly action?: ReactNode;
  readonly className?: string;
}

export function ErrorState({
  title = 'Unable to load this view',
  description,
  onRetry,
  retryLabel = 'Retry',
  action,
  className,
}: ErrorStateProps) {
  return (
    <Card
      role="alert"
      className={cn(
        'animate-saathi-fade-up border-emergency-red/25 bg-emergency-red-tint/50 text-center',
        className
      )}
    >
      <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-full bg-emergency-red-tint text-emergency-red">
        <AlertCircle className="h-6 w-6" aria-hidden="true" />
      </div>
      <h2 className="mt-3 text-base font-semibold text-navy">{title}</h2>
      <p className="mt-1 text-sm text-secondary-accessible">{description}</p>
      {onRetry || action ? (
        <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
          {onRetry ? (
            <Button
              variant="secondary"
              size="sm"
              onClick={onRetry}
              leftIcon={<RefreshCw className="h-4 w-4" aria-hidden="true" />}
            >
              {retryLabel}
            </Button>
          ) : null}
          {action}
        </div>
      ) : null}
    </Card>
  );
}

export interface EmptyStateProps {
  readonly title: string;
  readonly description: string;
  readonly icon?: ReactNode;
  readonly action?: ReactNode;
  readonly className?: string;
}

export function EmptyState({
  title,
  description,
  icon,
  action,
  className,
}: EmptyStateProps) {
  return (
    <Card className={cn('animate-saathi-fade-up text-center', className)}>
      <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-background text-secondary-accessible">
        {icon ?? <Inbox className="h-6 w-6" aria-hidden="true" />}
      </div>
      <h2 className="mt-3 text-base font-semibold text-navy">{title}</h2>
      <p className="mx-auto mt-1 max-w-sm text-sm text-secondary-accessible">
        {description}
      </p>
      {action ? <div className="mt-5 flex justify-center">{action}</div> : null}
    </Card>
  );
}
