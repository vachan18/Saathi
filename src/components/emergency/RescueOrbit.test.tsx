import { act, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it } from 'vitest';
import { AppRoutes } from '@/app/AppRoutes';
import { RescueOrbit } from '@/components/emergency/RescueOrbit';
import type {
  RescueRealtimeAdapter,
  RescueRealtimeHandlers,
} from '@/lib/adapters/rescueRealtimeAdapter';
import { buildRescueOrbitModel } from '@/lib/rescueOrbit';
import { lockActiveIncident, startSosCountdown } from '@/lib/sosStateMachine';
import type { LocationState, TrustedContact } from '@/types/emergency';

const SAMPLE_LOCATION: LocationState = {
  permission: 'granted',
  snapshot: {
    latitude: 12.9716,
    longitude: 77.5946,
    accuracyMeters: 12,
    timestamp: Date.now(),
    isApproximate: false,
    isStale: false,
    confidence: 'high',
    source: 'gps',
  },
  manualLandmark: '',
  isCapturing: false,
  errorCode: null,
  errorMessage: null,
};

function makeIncident(contacts: readonly TrustedContact[]) {
  const start = startSosCountdown(null, {
    emergencyType: 'medical',
    bystanderMode: false,
    silentMode: false,
    location: SAMPLE_LOCATION.snapshot,
    contacts,
    isOnline: true,
    now: Date.now(),
    countdownSeconds: 0,
  });
  if (!start.accepted) {
    throw new Error('Expected session start');
  }
  return lockActiveIncident(start.session);
}

describe('RescueOrbit Visualization & Realtime Integration', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it('1. Zero participants: renders central node and honest empty participant state', () => {
    const incident = makeIncident([]);
    const model = buildRescueOrbitModel(incident, SAMPLE_LOCATION, 'connected');

    render(<RescueOrbit model={model} />);

    expect(
      screen.getByRole('region', {
        name: /rescue orbit network visualization/i,
      })
    ).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: /central emergency node/i })
    ).toBeInTheDocument();
    expect(
      screen.getByText(/no connected participants in this session yet/i)
    ).toBeInTheDocument();
  });

  it('2. One participant: renders node and opens interactive participant details on click', async () => {
    const user = userEvent.setup();
    const contact: TrustedContact = {
      id: 'c-1',
      name: 'Meera Sharma',
      phone: '+919876543210',
      relationship: 'Sister',
      priorityOrder: 1,
      status: 'verified',
    };
    const incident = makeIncident([contact]);
    const model = buildRescueOrbitModel(incident, SAMPLE_LOCATION, 'connected');

    render(<RescueOrbit model={model} />);

    const nodeButton = screen.getByRole('button', {
      name: /meera sharma, trusted contact/i,
    });
    await user.click(nodeButton);

    expect(
      screen.getByRole('heading', { name: 'Meera Sharma' })
    ).toBeInTheDocument();
    expect(screen.getByText('+919876543210')).toBeInTheDocument();
  });

  it('3. Multiple participants, acceptance, completion & realtime disconnect via EmergencyDashboard', async () => {
    const user = userEvent.setup();
    let capturedHandlers: RescueRealtimeHandlers | null = null;

    const realtimeAdapter: RescueRealtimeAdapter = {
      subscribe: (_incidentId, handlers) => {
        capturedHandlers = handlers;
        handlers.onConnectionChange('connected');
        return () => {
          capturedHandlers = null;
        };
      },
    };

    window.localStorage.setItem(
      'saathi30.v1.contacts',
      JSON.stringify([
        {
          id: 'c-1',
          name: 'Meera',
          phone: '+919876543210',
          relationship: 'Sister',
          priorityOrder: 1,
          status: 'verified',
        },
        {
          id: 'c-2',
          name: 'Arjun',
          phone: '+919811122233',
          relationship: 'Brother',
          priorityOrder: 2,
          status: 'verified',
        },
      ])
    );

    render(
      <MemoryRouter initialEntries={['/hub']}>
        <AppRoutes emergencyDependencies={{ realtimeAdapter }} />
      </MemoryRouter>
    );

    await user.click(
      await screen.findByRole('button', { name: /trigger sos/i })
    );
    await user.click(screen.getByRole('button', { name: /send alert now/i }));

    await waitFor(() => {
      expect(
        screen.getByRole('region', {
          name: /rescue orbit network visualization/i,
        })
      ).toBeInTheDocument();
    });

    // Helper arrives as unconfirmed first -> NOT counted as active responder
    act(() => {
      capturedHandlers?.onHelperUpdate({
        id: 'h-1',
        name: 'Dr. Kavita',
        status: 'notified',
        orbitTier: 2,
        distanceMeters: 350,
        updatedAt: Date.now(),
      });
    });

    await waitFor(() => {
      expect(
        screen.getByRole('button', { name: /dr\. kavita, nearby helper/i })
      ).toBeInTheDocument();
    });
    expect(
      screen.getByRole('button', { name: /dr\. kavita/i })
    ).toHaveAttribute('aria-label', expect.stringContaining('Unconfirmed'));

    // Helper accepts -> becomes Active Responder
    act(() => {
      capturedHandlers?.onHelperUpdate({
        id: 'h-1',
        name: 'Dr. Kavita',
        status: 'accepted',
        orbitTier: 2,
        distanceMeters: 350,
        etaSeconds: 120,
        updatedAt: Date.now(),
      });
    });

    await waitFor(() => {
      expect(
        screen.getByRole('button', { name: /dr\. kavita/i })
      ).toHaveAttribute(
        'aria-label',
        expect.stringContaining('Accepted • Active Responder')
      );
    });

    // Helper completes assistance
    act(() => {
      capturedHandlers?.onHelperUpdate({
        id: 'h-1',
        name: 'Dr. Kavita',
        status: 'completed',
        orbitTier: 2,
        distanceMeters: 0,
        updatedAt: Date.now(),
      });
    });

    await waitFor(() => {
      expect(
        screen.getByRole('button', { name: /dr\. kavita/i })
      ).toHaveAttribute(
        'aria-label',
        expect.stringContaining('Completed Assistance')
      );
    });

    // Realtime disconnect
    act(() => {
      capturedHandlers?.onConnectionChange('disconnected');
    });

    await waitFor(() => {
      expect(screen.getByText('Realtime Disconnected')).toBeInTheDocument();
    });
    expect(
      screen.getByText(/displaying last known orbit state/i)
    ).toBeInTheDocument();
  });

  it('4. Mobile responsiveness & reduced/silent motion suppression', () => {
    const incident = makeIncident([]);
    const model = buildRescueOrbitModel(incident, SAMPLE_LOCATION, 'connected');

    const { container } = render(<RescueOrbit model={model} silentMode />);

    const svg = container.querySelector('svg[viewBox="0 0 400 400"]');
    expect(svg).toBeInTheDocument();

    // Silent mode suppresses pulse ring animation class
    expect(container.querySelector('.animate-saathi-orbit-ring')).toBeNull();
  });

  it('5. Realtime reconnection & participant inactive state update cleanly', () => {
    const incident = makeIncident([]);
    const reconnectingModel = buildRescueOrbitModel(
      {
        ...incident,
        helpers: [
          {
            id: 'h-2',
            name: 'Vikram',
            status: 'inactive',
            orbitTier: 2,
            updatedAt: Date.now(),
          },
        ],
      },
      SAMPLE_LOCATION,
      'reconnecting'
    );

    const { rerender } = render(<RescueOrbit model={reconnectingModel} />);
    expect(screen.getByText('Reconnecting…')).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: /vikram, nearby helper, inactive/i })
    ).toBeInTheDocument();

    const connectedModel = buildRescueOrbitModel(
      incident,
      SAMPLE_LOCATION,
      'connected'
    );
    rerender(<RescueOrbit model={connectedModel} />);
    expect(screen.getByText('Realtime Live')).toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: /vikram/i })
    ).not.toBeInTheDocument();
  });
});
