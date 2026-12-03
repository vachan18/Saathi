import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import { AppRoutes } from '@/app/AppRoutes';

describe('Application Routing & Accessibility Shell', () => {
  it('renders skip-to-content link and navigates from Landing to Readiness Hub', async () => {
    const user = userEvent.setup();

    render(
      <MemoryRouter initialEntries={['/']}>
        <AppRoutes />
      </MemoryRouter>
    );

    expect(
      screen.getByRole('link', { name: /skip to main content/i })
    ).toHaveAttribute('href', '#main-content');

    await user.click(
      screen.getByRole('button', { name: /open readiness hub/i })
    );

    expect(
      screen.getByRole('heading', { name: /readiness hub/i })
    ).toBeInTheDocument();
  });

  it('validates Passport form shell and renders Simulator focused layout', async () => {
    const user = userEvent.setup();

    render(
      <MemoryRouter initialEntries={['/passport']}>
        <AppRoutes />
      </MemoryRouter>
    );

    await user.click(
      screen.getByRole('button', { name: /validate passport shell/i })
    );
    expect(screen.getByRole('alert')).toHaveTextContent(
      /full name is required/i
    );

    await user.type(screen.getByLabelText(/full name/i), 'Priya Sharma');
    await user.click(
      screen.getByRole('button', { name: /validate passport shell/i })
    );
    expect(
      screen.getByText(/passport shell validated for priya sharma/i)
    ).toBeInTheDocument();
  });

  it('renders Simulator shell and 404 fallback route', () => {
    const { unmount } = render(
      <MemoryRouter initialEntries={['/simulator']}>
        <AppRoutes />
      </MemoryRouter>
    );

    expect(
      screen.getByRole('heading', { name: /rescue simulator shell/i })
    ).toBeInTheDocument();

    unmount();

    render(
      <MemoryRouter initialEntries={['/does-not-exist']}>
        <AppRoutes />
      </MemoryRouter>
    );

    expect(
      screen.getByRole('heading', { name: /route not found/i })
    ).toBeInTheDocument();
  });
});
