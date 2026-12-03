import { render, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { SimulatorPage } from '@/pages/SimulatorPage';

class MockBroadcastChannel {
  private static readonly channels = new Map<
    string,
    Set<MockBroadcastChannel>
  >();
  readonly name: string;
  onmessage: ((event: MessageEvent) => void) | null = null;

  constructor(name: string) {
    this.name = name;
    const set = MockBroadcastChannel.channels.get(name) ?? new Set();
    set.add(this);
    MockBroadcastChannel.channels.set(name, set);
  }

  postMessage(data: unknown): void {
    const peers = MockBroadcastChannel.channels.get(this.name);
    if (!peers) {
      return;
    }
    peers.forEach((peer) => {
      if (peer !== this && peer.onmessage) {
        peer.onmessage({ data } as MessageEvent);
      }
    });
  }

  close(): void {
    MockBroadcastChannel.channels.get(this.name)?.delete(this);
  }

  static reset(): void {
    MockBroadcastChannel.channels.clear();
  }
}

describe('SAATHI 30 Rescue Simulator — 3-Session Synchronization & Demo Reset', () => {
  const originalBroadcastChannel = globalThis.BroadcastChannel;

  beforeEach(() => {
    window.localStorage.clear();
    MockBroadcastChannel.reset();
    globalThis.BroadcastChannel =
      MockBroadcastChannel as unknown as typeof BroadcastChannel;
  });

  afterEach(() => {
    globalThis.BroadcastChannel = originalBroadcastChannel;
  });

  it('synchronizes all 10 demo steps across 3 separate role sessions and resets cleanly', async () => {
    const user = userEvent.setup();

    // Render 3 separate browser sessions: Victim, Family, Helper
    const victimSession = render(
      <MemoryRouter initialEntries={['/simulator?role=victim']}>
        <SimulatorPage />
      </MemoryRouter>
    );

    const familySession = render(
      <MemoryRouter initialEntries={['/simulator?role=family']}>
        <SimulatorPage />
      </MemoryRouter>
    );

    const helperSession = render(
      <MemoryRouter initialEntries={['/simulator?role=helper']}>
        <SimulatorPage />
      </MemoryRouter>
    );

    const victimScope = within(victimSession.container);
    const familyScope = within(familySession.container);
    const helperScope = within(helperSession.container);

    // Explicit simulation disclaimer present
    expect(
      victimScope.getByText(/\[SIMULATION — NO REAL ALERTS SENT\]/i)
    ).toBeInTheDocument();

    // 1. Victim activates simulated SOS
    await user.click(
      victimScope.getByRole('button', { name: /activate simulated sos/i })
    );

    // 2 & 3. Family session receives simulated alert immediately
    await waitFor(() => {
      expect(
        familyScope.getByText(/simulated alert received/i)
      ).toBeInTheDocument();
    });

    // 4. Family acknowledges
    await user.click(
      familyScope.getByRole('button', { name: /acknowledge simulated alert/i })
    );
    await waitFor(() => {
      expect(familyScope.getByText('Acknowledged')).toBeInTheDocument();
    });

    // 5. Helper discovers incident & offers assistance
    await waitFor(() => {
      expect(
        helperScope.getByText(/discovered: sim-inc-001/i)
      ).toBeInTheDocument();
    });
    await user.click(
      helperScope.getByRole('button', { name: /offer assistance/i })
    );

    // 6 & 7 & 8. Helper accepts task -> Rescue Orbit & Timeline update across Victim & Family
    await user.click(helperScope.getByRole('button', { name: /accept task/i }));

    await waitFor(() => {
      expect(victimScope.getByText(/status: accepted/i)).toBeInTheDocument();
      expect(
        familyScope.getByText(/dr\. kavita rao — accepted/i)
      ).toBeInTheDocument();
    });

    // 9. Helper starts progress & completes assistance
    await user.click(
      helperScope.getByRole('button', { name: /start progress/i })
    );
    await user.click(
      helperScope.getByRole('button', { name: /complete assistance/i })
    );

    await waitFor(() => {
      expect(victimScope.getByText(/status: completed/i)).toBeInTheDocument();
      expect(
        familyScope.getByText(/dr\. kavita rao completed simulated assistance/i)
      ).toBeInTheDocument();
    });

    // 10. Victim resolves incident safely
    await user.click(victimScope.getByRole('button', { name: /mark safe/i }));
    await waitFor(() => {
      expect(victimScope.getByText('RESOLVED SAFE')).toBeInTheDocument();
    });

    // Demo Reset synchronizes back to standby across all 3 sessions
    await user.click(victimScope.getByRole('button', { name: /reset demo/i }));

    await waitFor(() => {
      expect(victimScope.getByText('STANDBY')).toBeInTheDocument();
      expect(familyScope.getByText('Waiting')).toBeInTheDocument();
      expect(
        helperScope.getByText(
          /scanning for nearby \[simulated\] test incidents/i
        )
      ).toBeInTheDocument();
    });
  });

  it('switches role views cleanly while preserving simulation disclaimer', async () => {
    const user = userEvent.setup();
    const view = render(
      <MemoryRouter initialEntries={['/simulator']}>
        <SimulatorPage />
      </MemoryRouter>
    );
    const scope = within(view.container);

    await user.click(scope.getByRole('button', { name: /role 2: family/i }));
    expect(
      scope.getByRole('region', { name: /family view/i })
    ).toBeInTheDocument();
    expect(
      scope.queryByRole('region', { name: /victim view/i })
    ).not.toBeInTheDocument();
    expect(
      scope.getByText(/\[SIMULATION — NO REAL ALERTS SENT\]/i)
    ).toBeInTheDocument();
  });
});
