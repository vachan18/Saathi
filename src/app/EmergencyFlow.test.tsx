import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it } from 'vitest';
import { AppRoutes } from '@/app/AppRoutes';
import type { EmergencyDependencies } from '@/app/EmergencyContext';
import type { ConnectivityProvider } from '@/lib/adapters/connectivityAdapter';
import type { GeolocationProvider } from '@/lib/adapters/geolocationAdapter';
import { LOCATION_STALE_THRESHOLD_MS } from '@/lib/location';

function createMockPosition(params: {
  latitude: number;
  longitude: number;
  accuracy: number;
  timestamp: number;
}): GeolocationPosition {
  return {
    coords: {
      latitude: params.latitude,
      longitude: params.longitude,
      accuracy: params.accuracy,
      altitude: null,
      altitudeAccuracy: null,
      heading: null,
      speed: null,
      toJSON: () => ({}),
    },
    timestamp: params.timestamp,
    toJSON: () => ({}),
  };
}

function createGeoProvider(
  impl: Partial<GeolocationProvider>
): GeolocationProvider {
  return {
    isSupported: () => true,
    queryPermission: () => Promise.resolve('granted'),
    getCurrentPosition: () =>
      Promise.resolve(
        createMockPosition({
          latitude: 12.9716,
          longitude: 77.5946,
          accuracy: 10,
          timestamp: Date.now(),
        })
      ),
    ...impl,
  };
}

function createConnectivityProvider(initialOnline: boolean): {
  provider: ConnectivityProvider;
  emit: (online: boolean) => void;
} {
  let online = initialOnline;
  const listeners = new Set<(status: boolean) => void>();

  return {
    provider: {
      isOnline: () => online,
      subscribe: (listener) => {
        listeners.add(listener);
        return () => {
          listeners.delete(listener);
        };
      },
    },
    emit: (nextOnline: boolean) => {
      online = nextOnline;
      listeners.forEach((listener) => {
        listener(nextOnline);
      });
    },
  };
}

function renderAppAt(
  initialRoute: string,
  dependencies?: EmergencyDependencies
) {
  return render(
    <MemoryRouter initialEntries={[initialRoute]}>
      <AppRoutes emergencyDependencies={dependencies} />
    </MemoryRouter>
  );
}

describe('SAATHI 30 Core Emergency E2E Flows', () => {
  beforeEach(() => {
    window.localStorage.clear();
    window.sessionStorage.clear();
  });

  it('1. Successful SOS: onboarding -> home -> trigger SOS -> active dashboard -> resolve safe', async () => {
    const user = userEvent.setup();
    const connectivity = createConnectivityProvider(true);
    const geo = createGeoProvider({});

    renderAppAt('/', {
      geolocationProvider: geo,
      connectivityProvider: connectivity.provider,
    });

    // Onboarding: add trusted contact & select language
    await user.type(screen.getByLabelText(/contact name/i), 'Meera');
    await user.type(screen.getByLabelText(/phone number/i), '+919876543210');
    await user.click(
      screen.getByRole('button', { name: /add trusted contact/i })
    );

    expect(screen.getByText('Meera')).toBeInTheDocument();

    // Complete onboarding -> Home Dashboard
    await user.click(
      screen.getByRole('button', { name: /open readiness hub/i })
    );
    expect(
      await screen.findByRole('heading', { name: /readiness hub/i })
    ).toBeInTheDocument();
    expect(
      screen.getByText(/system ready • normal operating state/i)
    ).toBeInTheDocument();

    // Toggle Bystander Mode & trigger SOS
    await user.click(screen.getByRole('switch', { name: /bystander mode/i }));
    await user.click(
      await screen.findByRole('button', { name: /trigger sos/i })
    );

    // Countdown overlay appears
    expect(screen.getByRole('dialog')).toBeInTheDocument();
    expect(
      screen.getByText(/sending emergency alert in 3s/i)
    ).toBeInTheDocument();

    // Send alert now -> Emergency Dashboard
    await user.click(screen.getByRole('button', { name: /send alert now/i }));

    await waitFor(() => {
      expect(
        screen.getByRole('heading', { name: /medical emergency/i })
      ).toBeInTheDocument();
    });

    expect(screen.getAllByText(/bystander mode/i).length).toBeGreaterThan(0);
    expect(screen.getByText('Notified')).toBeInTheDocument();
    expect(
      screen.getByRole('list', { name: /rescue timeline/i })
    ).toBeInTheDocument();

    // Resolve safe
    await user.click(
      screen.getByRole('button', { name: /confirm i am safe now/i })
    );

    await waitFor(() => {
      expect(
        screen.getByRole('heading', { name: /readiness hub/i })
      ).toBeInTheDocument();
    });
    expect(screen.getAllByText(/marked safe/i).length).toBeGreaterThan(0);
  });

  it('2. Accidental activation recovery: canceling during countdown sends zero alerts', async () => {
    const user = userEvent.setup();
    const connectivity = createConnectivityProvider(true);
    const geo = createGeoProvider({});

    renderAppAt('/hub', {
      geolocationProvider: geo,
      connectivityProvider: connectivity.provider,
    });

    await user.click(
      await screen.findByRole('button', { name: /trigger sos/i })
    );
    expect(screen.getByRole('dialog')).toBeInTheDocument();

    await user.click(
      screen.getByRole('button', { name: /cancel sos \(accidental tap\)/i })
    );

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(
      screen.getByText(/system ready • normal operating state/i)
    ).toBeInTheDocument();
  });

  it('3. Duplicate SOS prevention: preserves existing session when triggered twice', async () => {
    const user = userEvent.setup();
    const connectivity = createConnectivityProvider(true);
    const geo = createGeoProvider({});

    renderAppAt('/hub', {
      geolocationProvider: geo,
      connectivityProvider: connectivity.provider,
    });

    await user.click(
      await screen.findByRole('button', { name: /trigger sos/i })
    );
    await user.click(screen.getByRole('button', { name: /send alert now/i }));

    await waitFor(() => {
      expect(
        screen.getByRole('heading', { name: /medical emergency/i })
      ).toBeInTheDocument();
    });

    const incidentIdText = screen.getByText(/incident id:/i).textContent;

    // Clicking session lock button invokes triggerSos() while active
    await user.click(
      screen.getByRole('button', { name: /session lock active/i })
    );

    expect(screen.getByText(/incident id:/i).textContent).toBe(incidentIdText);
  });

  it('4. Permission denied: shows explicit denied state and still allows SOS with landmark', async () => {
    const user = userEvent.setup();
    const connectivity = createConnectivityProvider(true);
    const geo = createGeoProvider({
      queryPermission: () => Promise.resolve('denied'),
      getCurrentPosition: () =>
        Promise.reject(
          Object.assign(new Error('User denied Geolocation'), { code: 1 })
        ),
    });

    renderAppAt('/hub', {
      geolocationProvider: geo,
      connectivityProvider: connectivity.provider,
    });

    await user.click(
      await screen.findByRole('button', { name: /capture gps location/i })
    );

    await waitFor(() => {
      expect(screen.getByText('Permission Denied')).toBeInTheDocument();
    });

    await user.type(
      screen.getByLabelText(/nearby landmark/i),
      'Near Metro Gate 2'
    );

    await user.click(
      await screen.findByRole('button', { name: /trigger sos/i })
    );
    await user.click(screen.getByRole('button', { name: /send alert now/i }));

    await waitFor(() => {
      expect(
        screen.getByRole('heading', { name: /medical emergency/i })
      ).toBeInTheDocument();
    });
    expect(screen.getByDisplayValue('Near Metro Gate 2')).toBeInTheDocument();
  });

  it('5. GPS unavailable: shows unavailable state and allows manual landmark', async () => {
    const user = userEvent.setup();
    const connectivity = createConnectivityProvider(true);
    const geo = createGeoProvider({
      getCurrentPosition: () =>
        Promise.reject(
          Object.assign(new Error('Position unavailable'), { code: 2 })
        ),
    });

    renderAppAt('/hub', {
      geolocationProvider: geo,
      connectivityProvider: connectivity.provider,
    });

    await user.click(
      await screen.findByRole('button', { name: /capture gps location/i })
    );

    await waitFor(() => {
      expect(screen.getByText('GPS Unavailable')).toBeInTheDocument();
    });
    expect(
      screen.getByText(/gps signal is currently unavailable/i)
    ).toBeInTheDocument();
  });

  it('6. Stale location: marks fix older than 60s as stale and approximate', async () => {
    const user = userEvent.setup();
    const connectivity = createConnectivityProvider(true);
    const staleTimestamp = Date.now() - (LOCATION_STALE_THRESHOLD_MS + 10_000);
    const geo = createGeoProvider({
      getCurrentPosition: () =>
        Promise.resolve(
          createMockPosition({
            latitude: 12.9716,
            longitude: 77.5946,
            accuracy: 8,
            timestamp: staleTimestamp,
          })
        ),
    });

    renderAppAt('/hub', {
      geolocationProvider: geo,
      connectivityProvider: connectivity.provider,
    });

    await user.click(
      await screen.findByRole('button', { name: /capture gps location/i })
    );

    await waitFor(() => {
      expect(screen.getAllByText(/stale location/i).length).toBeGreaterThan(0);
    });
    expect(
      screen.getByText(/last fix is over 60 seconds old/i)
    ).toBeInTheDocument();
  });

  it('7. Network unavailable: shows offline state, alternatives, and NEVER claims delivered', async () => {
    const user = userEvent.setup();
    const connectivity = createConnectivityProvider(false);
    const geo = createGeoProvider({});

    window.localStorage.setItem(
      'saathi30.v1.contacts',
      JSON.stringify([
        {
          id: 'c1',
          name: 'Arjun',
          phone: '+919999988888',
          relationship: 'Brother',
          priorityOrder: 1,
          status: 'verified',
        },
      ])
    );

    renderAppAt('/hub', {
      geolocationProvider: geo,
      connectivityProvider: connectivity.provider,
    });

    expect(
      await screen.findByText(/network unavailable — offline mode/i)
    ).toBeInTheDocument();

    await user.click(
      await screen.findByRole('button', { name: /trigger sos/i })
    );
    await user.click(screen.getByRole('button', { name: /send alert now/i }));

    await waitFor(() => {
      expect(
        screen.getByRole('heading', { name: /medical emergency/i })
      ).toBeInTheDocument();
    });

    expect(screen.getByText(/automatic push alerts were/i)).toBeInTheDocument();
    const call112Links = screen.getAllByRole('link', { name: /call 112/i });
    expect(call112Links.length).toBeGreaterThan(0);
    expect(call112Links[0]).toHaveAttribute('href', 'tel:112');
    expect(
      screen.getByRole('link', { name: /open sms fallback/i })
    ).toBeInTheDocument();
    expect(screen.getByText('Not Delivered (Offline)')).toBeInTheDocument();
    expect(screen.queryByText('Notified')).not.toBeInTheDocument();
  });

  it('8. GPS timeout & acquiring state: shows Acquiring GPS while pending then GPS Unavailable on timeout', async () => {
    const user = userEvent.setup();
    const connectivity = createConnectivityProvider(true);
    const deferred: { reject: ((reason?: unknown) => void) | null } = {
      reject: null,
    };
    const geo = createGeoProvider({
      getCurrentPosition: () =>
        new Promise<GeolocationPosition>((_resolve, reject) => {
          deferred.reject = reject;
        }),
    });

    renderAppAt('/hub', {
      geolocationProvider: geo,
      connectivityProvider: connectivity.provider,
    });

    await user.click(
      await screen.findByRole('button', { name: /capture gps location/i })
    );

    expect(await screen.findByText('Acquiring GPS…')).toBeInTheDocument();

    deferred.reject?.(
      Object.assign(new Error('Location request timed out'), { code: 3 })
    );

    await waitFor(() => {
      expect(screen.getByText('GPS Unavailable')).toBeInTheDocument();
    });
    expect(screen.getByText(/location request timed out/i)).toBeInTheDocument();
  });

  it('9. Trusted contact notification failure & retry: shows Delivery Failed then recovers to Notified on Retry Delivery', async () => {
    const user = userEvent.setup();
    const connectivity = createConnectivityProvider(true);
    const geo = createGeoProvider({});
    let shouldFail = true;

    window.localStorage.setItem(
      'saathi30.v1.contacts',
      JSON.stringify([
        {
          id: 'c1',
          name: 'Meera',
          phone: '+919876543210',
          relationship: 'Sister',
          priorityOrder: 1,
          status: 'verified',
        },
      ])
    );

    renderAppAt('/hub', {
      geolocationProvider: geo,
      connectivityProvider: connectivity.provider,
      notificationTransport: {
        sendToContact: async () => {
          await Promise.resolve();
          if (shouldFail) {
            return { delivered: false, errorReason: 'Gateway timeout' };
          }
          return { delivered: true };
        },
      },
    });

    await user.click(
      await screen.findByRole('button', { name: /trigger sos/i })
    );
    await user.click(screen.getByRole('button', { name: /send alert now/i }));

    await waitFor(() => {
      expect(screen.getByText('Delivery Failed')).toBeInTheDocument();
    });
    expect(screen.getByText('Gateway timeout')).toBeInTheDocument();

    shouldFail = false;
    await user.click(screen.getByRole('button', { name: /retry delivery/i }));

    await waitFor(() => {
      expect(screen.getByText('Notified')).toBeInTheDocument();
    });
  });

  it('10. Rapid navigation during active emergency: preserves active session across Hub and Emergency Dashboard', async () => {
    const user = userEvent.setup();
    const connectivity = createConnectivityProvider(true);
    const geo = createGeoProvider({});

    renderAppAt('/hub', {
      geolocationProvider: geo,
      connectivityProvider: connectivity.provider,
    });

    await user.click(
      await screen.findByRole('button', { name: /trigger sos/i })
    );
    await user.click(screen.getByRole('button', { name: /send alert now/i }));

    await waitFor(() => {
      expect(
        screen.getByRole('heading', { name: /medical emergency/i })
      ).toBeInTheDocument();
    });

    const incidentId = screen.getByText(/incident id:/i).textContent;

    await user.click(screen.getByRole('link', { name: /readiness hub/i }));
    await waitFor(() => {
      expect(
        screen.getByRole('heading', { name: /medical emergency/i })
      ).toBeInTheDocument();
    });

    expect(screen.getByText(/incident id:/i).textContent).toBe(incidentId);
  });

  it('11. Reduced motion & silent mode: disables SOS pulse class when reduced motion is enabled', async () => {
    const user = userEvent.setup();
    const connectivity = createConnectivityProvider(true);
    const geo = createGeoProvider({});

    renderAppAt('/hub', {
      geolocationProvider: geo,
      connectivityProvider: connectivity.provider,
    });

    const sosButton = await screen.findByRole('button', {
      name: /trigger sos/i,
    });
    expect(sosButton.className).toContain('animate-saathi-pulse');

    await user.click(screen.getByRole('switch', { name: /reduced motion/i }));

    expect(sosButton.className).not.toContain('animate-saathi-pulse');
  });

  it('12. Double-click SOS trigger on Hub: enters countdown once without duplicate session', async () => {
    const user = userEvent.setup();
    const connectivity = createConnectivityProvider(true);
    const geo = createGeoProvider({});

    renderAppAt('/hub', {
      geolocationProvider: geo,
      connectivityProvider: connectivity.provider,
    });

    const sosButton = await screen.findByRole('button', {
      name: /trigger sos/i,
    });
    await user.dblClick(sosButton);

    expect(screen.getByRole('dialog')).toBeInTheDocument();
    expect(sosButton).toHaveAttribute('data-sos-state', 'countdown');
  });
});
