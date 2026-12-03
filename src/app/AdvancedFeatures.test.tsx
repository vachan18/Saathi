import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AppRoutes } from '@/app/AppRoutes';
import type { ConnectivityProvider } from '@/lib/adapters/connectivityAdapter';
import {
  matchVoiceTriggerPhrase,
  speakFeedbackIfAllowed,
  type VoiceProvider,
} from '@/lib/adapters/voiceAdapter';

function createOfflineConnectivity(): ConnectivityProvider {
  return {
    isOnline: () => false,
    subscribe: () => () => undefined,
  };
}

function createVoiceProvider(
  overrides?: Partial<VoiceProvider>
): VoiceProvider {
  return {
    getCompatibility: () => ({
      recognitionSupported: true,
      synthesisSupported: true,
    }),
    queryMicPermission: () => Promise.resolve('prompt'),
    createRecognition: () => null,
    speak: () => true,
    cancelSpeech: () => undefined,
    ...overrides,
  };
}

describe('SAATHI 30 Advanced Features', () => {
  beforeEach(() => {
    window.localStorage.clear();
    document.documentElement.classList.remove(
      'saathi-large-text',
      'saathi-high-contrast',
      'saathi-reduced-motion'
    );
  });

  it('1. Offline SMS fallback distinguishes prepared, handed-off, and confirmed/failed states without faking delivery', async () => {
    const user = userEvent.setup();

    render(
      <MemoryRouter initialEntries={['/hub']}>
        <AppRoutes
          emergencyDependencies={{
            connectivityProvider: createOfflineConnectivity(),
          }}
        />
      </MemoryRouter>
    );

    expect(screen.getByText('SMS Prepared')).toBeInTheDocument();
    expect(
      screen.getByText(/prefilled emergency sms is ready\. not yet sent\./i)
    ).toBeInTheDocument();

    await user.click(screen.getByRole('link', { name: /open sms fallback/i }));

    expect(screen.getByText('Handed Off to SMS App')).toBeInTheDocument();
    expect(
      screen.getByText(/delivery is not confirmed until you send it/i)
    ).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /confirm sms sent/i }));
    expect(screen.getByText('SMS Confirmed by User')).toBeInTheDocument();
  });

  it('2. Voice unavailable & mic permission denied degrade gracefully with working text alternatives', async () => {
    const user = userEvent.setup();
    const unsupportedVoice = createVoiceProvider({
      getCompatibility: () => ({
        recognitionSupported: false,
        synthesisSupported: false,
      }),
      queryMicPermission: () => Promise.resolve('unsupported'),
    });

    const { unmount } = render(
      <MemoryRouter initialEntries={['/hub']}>
        <AppRoutes
          emergencyDependencies={{ voiceProvider: unsupportedVoice }}
        />
      </MemoryRouter>
    );

    expect(
      screen.getByText(/browser speech recognition is unavailable/i)
    ).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: /start voice listening/i })
    ).toBeDisabled();

    // Text alternative triggers SOS countdown cleanly
    await user.click(
      screen.getByRole('button', { name: /text trigger: safety sos/i })
    );
    expect(screen.getByRole('dialog')).toBeInTheDocument();
    unmount();

    // Permission denied scenario
    const deniedVoice = createVoiceProvider({
      queryMicPermission: () => Promise.resolve('denied'),
    });
    render(
      <MemoryRouter initialEntries={['/hub']}>
        <AppRoutes emergencyDependencies={{ voiceProvider: deniedVoice }} />
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(
        screen.getByRole('button', { name: /start voice listening/i })
      ).toBeDisabled();
    });
  });

  it('3. Voice matching supports English, Hindi, and Kannada, and Silent Mode suppresses spoken output', () => {
    expect(matchVoiceTriggerPhrase('Help me').matched).toBe(true);
    expect(matchVoiceTriggerPhrase('मदद करो').matched).toBe(true);
    expect(matchVoiceTriggerPhrase('ಸಹಾಯ ಮಾಡಿ').matched).toBe(true);

    const speak = vi.fn(() => true);
    const cancelSpeech = vi.fn();
    const provider = createVoiceProvider({ speak, cancelSpeech });

    expect(speakFeedbackIfAllowed('SOS active', 'kn', true, provider)).toBe(
      false
    );
    expect(cancelSpeech).toHaveBeenCalledOnce();
    expect(speak).not.toHaveBeenCalled();

    expect(speakFeedbackIfAllowed('SOS active', 'kn', false, provider)).toBe(
      true
    );
    expect(speak).toHaveBeenCalledWith('SOS active', 'kn-IN');
  });

  it('4. Passport privacy controls lock, authorize, revoke, and never persist medical data in localStorage', async () => {
    const user = userEvent.setup();
    window.localStorage.setItem(
      'saathi30.v1.passport',
      JSON.stringify({ fullName: 'Stale Plaintext Leak' })
    );

    render(
      <MemoryRouter initialEntries={['/passport']}>
        <AppRoutes />
      </MemoryRouter>
    );

    // Legacy plaintext passport entry must be purged on mount
    expect(window.localStorage.getItem('saathi30.v1.passport')).toBeNull();

    await user.type(screen.getByLabelText(/full name/i), 'Priya Sharma');
    await user.type(
      screen.getByLabelText(/voluntarily provided allergies/i),
      'Penicillin'
    );
    await user.click(
      screen.getByRole('button', { name: /save emergency passport/i })
    );

    expect(screen.getByText(/penicillin/i)).toBeInTheDocument();
    // SEC-01: Saving passport must never write plaintext medical data to localStorage
    expect(window.localStorage.getItem('saathi30.v1.passport')).toBeNull();

    // Lock passport -> medical details hidden
    await user.click(screen.getByRole('button', { name: /lock passport/i }));
    expect(
      screen.getByText(/sensitive medical details protected/i)
    ).toBeInTheDocument();
    expect(screen.queryByText(/penicillin/i)).not.toBeInTheDocument();

    // Re-authorize -> medical details visible again
    await user.click(screen.getByRole('button', { name: /authorize view/i }));
    expect(screen.getByText(/penicillin/i)).toBeInTheDocument();

    // Revoke & Delete Passport -> clears medical record
    await user.click(
      screen.getByRole('button', { name: /revoke & delete passport/i })
    );
    expect(
      screen.getByText(/no emergency passport saved/i)
    ).toBeInTheDocument();
    expect(window.localStorage.getItem('saathi30.v1.passport')).toBeNull();
  });

  it('5. Accessibility controls toggle root classes & Silent Rescue + Emergency History work end-to-end', async () => {
    const user = userEvent.setup();

    render(
      <MemoryRouter initialEntries={['/hub']}>
        <AppRoutes />
      </MemoryRouter>
    );

    await user.click(screen.getByRole('switch', { name: /large text/i }));
    await user.click(screen.getByRole('switch', { name: /high contrast/i }));
    await user.click(screen.getByRole('switch', { name: /reduced motion/i }));

    expect(document.documentElement).toHaveClass(
      'saathi-large-text',
      'saathi-high-contrast',
      'saathi-reduced-motion'
    );

    // Trigger SOS -> Send Now -> Silent Rescue text note -> Resolve Safe -> Check History
    await user.click(screen.getByRole('button', { name: /trigger sos/i }));
    await user.click(screen.getByRole('button', { name: /send alert now/i }));

    await waitFor(() => {
      expect(
        screen.getByRole('region', {
          name: /silent rescue text communication/i,
        })
      ).toBeInTheDocument();
    });

    await user.click(
      screen.getByRole('button', {
        name: /i cannot speak right now — send help quietly/i,
      })
    );

    expect(
      screen.getByText(/text check-in: i cannot speak right now/i)
    ).toBeInTheDocument();

    await user.click(
      screen.getByRole('button', { name: /confirm i am safe now/i })
    );

    await waitFor(() => {
      expect(
        screen.getByRole('region', { name: /emergency history/i })
      ).toBeInTheDocument();
    });

    expect(screen.getByText('1 Recorded')).toBeInTheDocument();
    expect(screen.getByText('Resolved Safe')).toBeInTheDocument();
  });
});
