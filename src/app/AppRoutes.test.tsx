import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it } from 'vitest';
import { AppRoutes } from '@/app/AppRoutes';

describe('Application Routing & Accessibility Shell', () => {
  beforeEach(() => {
    window.localStorage.clear();
    window.sessionStorage.clear();
  });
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
      await screen.findByRole('heading', { name: /readiness hub/i })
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
      await screen.findByRole('button', { name: /save emergency passport/i })
    );
    expect(screen.getByRole('alert')).toHaveTextContent(
      /full name is required/i
    );

    await user.type(screen.getByLabelText(/full name/i), 'Priya Sharma');
    await user.click(
      await screen.findByRole('button', { name: /save emergency passport/i })
    );
    expect(
      screen.getByText(/emergency passport active for priya sharma/i)
    ).toBeInTheDocument();
  });

  it('renders Simulator shell and 404 fallback route', async () => {
    const { unmount } = render(
      <MemoryRouter initialEntries={['/simulator']}>
        <AppRoutes />
      </MemoryRouter>
    );

    expect(
      await screen.findByRole('heading', { name: /rescue simulator/i })
    ).toBeInTheDocument();

    unmount();

    render(
      <MemoryRouter initialEntries={['/does-not-exist']}>
        <AppRoutes />
      </MemoryRouter>
    );

    expect(
      await screen.findByRole('heading', { name: /route not found/i })
    ).toBeInTheDocument();
  });

  it('supports rapid consecutive navigation across primary routes with active state and zero landing animation delay', async () => {
    const user = userEvent.setup();

    const { container } = render(
      <MemoryRouter initialEntries={['/']}>
        <AppRoutes />
      </MemoryRouter>
    );

    // Landing route renders immediately without entrance animation wrapper
    expect(container.querySelector('.animate-saathi-fade-up')).toBeNull();

    await user.click(
      screen.getByRole('button', { name: /open readiness hub/i })
    );
    expect(
      await screen.findByRole('heading', { name: /readiness hub/i })
    ).toBeInTheDocument();
    expect(container.querySelector('.animate-saathi-fade-up')).not.toBeNull();

    // Rapid consecutive navigation via primary nav
    const [passportLink] = screen.getAllByRole('link', { name: /passport/i });
    expect(passportLink).toBeDefined();
    if (passportLink) {
      await user.click(passportLink);
    }
    expect(
      await screen.findByRole('heading', {
        name: /digital emergency passport/i,
      })
    ).toBeInTheDocument();

    const [circleLink] = screen.getAllByRole('link', { name: /circle/i });
    expect(circleLink).toBeDefined();
    if (circleLink) {
      await user.click(circleLink);
    }
    expect(
      await screen.findByRole('heading', { name: /trusted circle/i })
    ).toBeInTheDocument();
  });

  it('keeps active emergency status visible in global navigation and returns immediately to /emergency', async () => {
    const user = userEvent.setup();
    window.sessionStorage.setItem(
      'saathi30.v1.active_incident',
      JSON.stringify({
        id: 'INC-NAV-1',
        clientSessionKey: 'k-nav-1',
        status: 'active',
        emergencyType: 'medical',
        bystanderMode: false,
        silentMode: false,
        triggeredAt: Date.now(),
        countdownRemainingSec: 0,
        currentOrbit: 1,
        location: null,
        contactDeliveries: [],
        timeline: [],
        isOfflineAtTrigger: false,
      })
    );

    render(
      <MemoryRouter initialEntries={['/passport']}>
        <AppRoutes />
      </MemoryRouter>
    );

    const sosLink = await screen.findByRole('link', { name: /sos active/i });
    expect(sosLink).toHaveAttribute('href', '/emergency');

    await user.click(sosLink);
    expect(
      await screen.findByRole('heading', { name: /medical emergency/i })
    ).toBeInTheDocument();
  });
});
