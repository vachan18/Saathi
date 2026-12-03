import { Component, type ReactNode } from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';

interface ErrorBoundaryProps {
  readonly children: ReactNode;
  readonly fallbackTitle?: string;
}

interface ErrorBoundaryState {
  readonly hasError: boolean;
}

export class ErrorBoundary extends Component<
  ErrorBoundaryProps,
  ErrorBoundaryState
> {
  public override state: ErrorBoundaryState = {
    hasError: false,
  };

  public static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  public override componentDidCatch(): void {
    // Deliberately avoid logging potential PII or stack details to console in production.
  }

  private readonly handleReset = (): void => {
    this.setState({ hasError: false });
  };

  public override render(): ReactNode {
    if (this.state.hasError) {
      return (
        <main className="flex min-h-dvh items-center justify-center bg-background px-4 py-10">
          <Card className="w-full max-w-md text-center" role="alert">
            <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-emergency-red-tint text-emergency-red">
              <AlertTriangle className="h-6 w-6" aria-hidden="true" />
            </div>
            <h1 className="text-xl font-bold text-navy">
              {this.props.fallbackTitle ?? 'Something went wrong'}
            </h1>
            <p className="mt-2 text-sm text-secondary-accessible">
              SAATHI 30 encountered an unexpected interface error. You can
              recover safely without losing your emergency readiness.
            </p>
            <div className="mt-6 flex flex-col gap-2.5 sm:flex-row sm:justify-center">
              <Button
                variant="primary"
                onClick={this.handleReset}
                leftIcon={<RotateCcw className="h-4 w-4" aria-hidden="true" />}
              >
                Try Again
              </Button>
              <a
                href="tel:112"
                className="inline-flex min-h-11 items-center justify-center rounded-[var(--radius-md)] bg-emergency-red px-5 text-[15px] font-semibold text-white hover:bg-emergency-red-hover"
              >
                Call 112 Directly
              </a>
            </div>
          </Card>
        </main>
      );
    }

    return this.props.children;
  }
}
