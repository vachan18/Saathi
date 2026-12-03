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
import type { SupabaseEmergencyService } from '@/services/supabaseEmergencyService';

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

    expect(await screen.findByText('SMS Prepared')).toBeInTheDocument();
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
      await screen.findByText(/browser speech recognition is unavailable/i)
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

    // SEC-01: First-time responder sharing must default to OFF (explicit opt-in required)
    const shareSwitch = await screen.findByRole('switch', {
      name: /share passport with accepted responders during sos/i,
    });
    expect(shareSwitch).not.toBeChecked();

    await user.type(screen.getByLabelText(/full name/i), 'Priya Sharma');
    await user.type(
      screen.getByLabelText(/voluntarily provided allergies/i),
      'Penicillin'
    );
    await user.click(
      screen.getByRole('button', { name: /save emergency passport/i })
    );

    expect(screen.getByText(/penicillin/i)).toBeInTheDocument();
    expect(screen.getByText(/private only/i)).toBeInTheDocument();

    // Explicit opt-in enables SOS sharing
    const updatedSwitch = screen.getByRole('switch', {
      name: /share passport with accepted responders during sos/i,
    });
    await user.click(updatedSwitch);
    expect(updatedSwitch).toBeChecked();
    await user.click(
      screen.getByRole('button', { name: /save emergency passport/i })
    );
    await waitFor(() => {
      expect(screen.getByText(/sos sharing enabled/i)).toBeInTheDocument();
    });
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

    await user.click(
      await screen.findByRole('switch', { name: /large text/i })
    );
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

  it('6. Hydrates Passport asynchronously from server while preserving unsaved user edits and supports save/revoke/delete', async () => {
    const user = userEvent.setup();

    let resolveGetPassport!: (value: {
      ok: true;
      data: {
        fullName: string;
        bloodGroup: string;
        emergencyContactName: string;
        emergencyContactPhone: string;
        allergies: string;
        medicalInfo: string;
        preferredLanguage: 'en';
        shareDuringSos: boolean;
        updatedAt: number;
      };
    }) => void;

    const asyncGetPassport = new Promise<{
      ok: true;
      data: {
        fullName: string;
        bloodGroup: string;
        emergencyContactName: string;
        emergencyContactPhone: string;
        allergies: string;
        medicalInfo: string;
        preferredLanguage: 'en';
        shareDuringSos: boolean;
        updatedAt: number;
      };
    }>((resolve) => {
      resolveGetPassport = resolve;
    });

    const mockSupabaseService = {
      getEmergencyPassport: vi.fn(() => asyncGetPassport),
      upsertEmergencyPassport: vi.fn((p: unknown) =>
        Promise.resolve({ ok: true, data: p })
      ),
      upsertUserProfile: vi.fn(() => Promise.resolve({ ok: true, data: {} })),
      revokePassportSosSharing: vi.fn(() =>
        Promise.resolve({ ok: true, data: true })
      ),
      deleteEmergencyPassport: vi.fn(() =>
        Promise.resolve({ ok: true, data: null })
      ),
    } as unknown as SupabaseEmergencyService;

    render(
      <MemoryRouter initialEntries={['/passport']}>
        <AppRoutes
          emergencyDependencies={{
            supabaseService: mockSupabaseService,
          }}
        />
      </MemoryRouter>
    );

    // User begins typing an unsaved edit before async server hydration completes
    const nameInput = await screen.findByLabelText(/full name/i);
    await user.type(nameInput, 'Unsaved Custom Name');
    expect(nameInput).toHaveValue('Unsaved Custom Name');

    // Background server hydration arrives
    resolveGetPassport({
      ok: true,
      data: {
        fullName: 'Server Priya',
        bloodGroup: 'B+',
        emergencyContactName: 'Meera',
        emergencyContactPhone: '+919876543210',
        allergies: 'Latex',
        medicalInfo: 'Asthma',
        preferredLanguage: 'en',
        shareDuringSos: false,
        updatedAt: Date.now(),
      },
    });

    // Authorize view once server passport arrives; unedited fields hydrate while unsaved fullName edit is preserved
    await waitFor(() => {
      expect(
        screen.getByRole('button', { name: /authorize view/i })
      ).toBeInTheDocument();
    });
    await user.click(screen.getByRole('button', { name: /authorize view/i }));

    await waitFor(() => {
      expect(
        screen.getByLabelText(/voluntarily provided allergies/i)
      ).toHaveValue('Latex');
    });
    expect(screen.getByLabelText(/full name/i)).toHaveValue(
      'Unsaved Custom Name'
    );

    // Save -> calls upsertEmergencyPassport
    await user.click(
      screen.getByRole('button', { name: /save emergency passport/i })
    );
    await waitFor(() => {
      expect(mockSupabaseService.upsertEmergencyPassport).toHaveBeenCalled();
    });

    // Revoke & Delete -> calls revokePassportSosSharing and deleteEmergencyPassport
    await user.click(
      screen.getByRole('button', { name: /revoke & delete passport/i })
    );
    await waitFor(() => {
      expect(mockSupabaseService.revokePassportSosSharing).toHaveBeenCalled();
      expect(mockSupabaseService.deleteEmergencyPassport).toHaveBeenCalled();
    });
  });
});
