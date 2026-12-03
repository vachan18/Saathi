import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { ErrorBoundary } from '@/components/feedback/ErrorBoundary';
import {
  EmptyState,
  ErrorState,
  LoadingState,
} from '@/components/feedback/StateViews';

describe('Feedback & State Components', () => {
  it('renders LoadingState with polite live status', () => {
    render(<LoadingState label="Acquiring GPS…" />);

    const status = screen.getByRole('status');
    expect(status).toHaveTextContent(/acquiring gps/i);
  });

  it('renders ErrorState and invokes retry callback', async () => {
    const user = userEvent.setup();
    const onRetry = vi.fn();

    render(
      <ErrorState
        title="Network Unavailable"
        description="Could not reach relay."
        onRetry={onRetry}
      />
    );

    expect(screen.getByRole('alert')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /retry/i }));
    expect(onRetry).toHaveBeenCalledTimes(1);
  });

  it('renders EmptyState with title and description', () => {
    render(
      <EmptyState
        title="No Contacts"
        description="Add trusted contacts to get started."
      />
    );

    expect(
      screen.getByRole('heading', { name: /no contacts/i })
    ).toBeInTheDocument();
  });

  it('catches render errors in ErrorBoundary and recovers on Try Again', async () => {
    const user = userEvent.setup();
    const consoleSpy = vi
      .spyOn(console, 'error')
      .mockImplementation(() => undefined);

    let shouldThrow = true;

    function Bomb() {
      if (shouldThrow) {
        throw new Error('Test render crash');
      }
      return <p>Recovered cleanly</p>;
    }

    render(
      <ErrorBoundary>
        <Bomb />
      </ErrorBoundary>
    );

    expect(screen.getByRole('alert')).toBeInTheDocument();
    expect(
      screen.getByRole('link', { name: /call 112 directly/i })
    ).toHaveAttribute('href', 'tel:112');

    shouldThrow = false;
    await user.click(screen.getByRole('button', { name: /try again/i }));
    expect(screen.getByText(/recovered cleanly/i)).toBeInTheDocument();

    consoleSpy.mockRestore();
  });
});
