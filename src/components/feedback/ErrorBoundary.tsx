import { Component, type ReactNode } from 'react';
import { AlertTriangle, RotateCcw } from '@/ui/icons';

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
        <main className="flex min-h-dvh items-center justify-center bg-paper px-5 py-10">
          <div
            className="w-full max-w-sm rounded-[24px] bg-surface p-6 text-center shadow-card ring-1 ring-line"
            role="alert"
          >
            <div className="mx-auto mb-4 grid size-12 place-items-center rounded-full bg-sos-soft text-sos">
              <AlertTriangle className="size-6" aria-hidden="true" />
            </div>
            <h1 className="font-display text-[22px] font-bold text-ink">
              {this.props.fallbackTitle ?? 'Something went wrong'}
            </h1>
            <p className="mt-2 text-[15px] text-ink-2">
              The screen hit an error. If this is an emergency, call 112 now —
              it works without the app.
            </p>
            <div className="mt-6 grid gap-2.5">
              <a
                href="tel:112"
                className="flex h-14 items-center justify-center rounded-[18px] bg-sos text-[17px] font-semibold text-white"
              >
                Call 112
              </a>
              <button
                type="button"
                onClick={this.handleReset}
                className="flex h-12 items-center justify-center gap-2 rounded-[16px] bg-sunken text-[15px] font-semibold text-ink"
              >
                <RotateCcw className="size-4" aria-hidden="true" /> Try again
              </button>
            </div>
          </div>
        </main>
      );
    }

    return this.props.children;
  }
}
