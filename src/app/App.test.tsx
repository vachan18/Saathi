import {
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it } from 'vitest';
import { AppRoutes } from '@/app/AppRoutes';
import { setPrefs } from '@/lib/prefs';

function seedReadyUser() {
  window.localStorage.setItem(
    'saathi30.v1.onboarding',
    JSON.stringify({
      completed: true,
      language: 'en',
      permissionsExplained: true,
    })
  );
  window.localStorage.setItem(
    'saathi30.v1.contacts',
    JSON.stringify([
      {
        id: 'c1',
        name: 'Arjun Rao',
        phone: '+919000000001',
        relationship: 'Son',
        priorityOrder: 1,
        status: 'verified',
      },
      {
        id: 'c2',
        name: 'Meera Iyer',
        phone: '+919000000002',
        relationship: 'Neighbour',
        priorityOrder: 2,
        status: 'verified',
      },
    ])
  );
}

function renderAt(path: string) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <AppRoutes />
    </MemoryRouter>
  );
}

describe('Saathi app', () => {
  beforeEach(() => {
    window.localStorage.clear();
    window.sessionStorage.clear();
  });

  it('sends first-time users to onboarding, with SOS available before setup', async () => {
    renderAt('/');
    expect(
      await screen.findByRole('heading', { name: /help, in one tap/i })
    ).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: /emergency\? sos now/i })
    ).toBeInTheDocument();
  });

  it('one tap → cancellable countdown → live SOS → hold to mark safe', async () => {
    seedReadyUser();
    const user = userEvent.setup();
    renderAt('/');

    await user.click(await screen.findByRole('button', { name: /send sos/i }));
    const dialog = await screen.findByRole('alertdialog');
    expect(within(dialog).getByText(/arjun, meera/i)).toBeInTheDocument();

    // Accidental tap is recoverable.
    await user.click(within(dialog).getByRole('button', { name: /cancel/i }));
    // The red surface morphs back into the orb; the orb is tappable again at once.
    await user.click(await screen.findByRole('button', { name: /send sos/i }));
    await user.click(await screen.findByRole('button', { name: /send now/i }));
    expect(await screen.findByText(/sos live/i)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /call 112/i })).toHaveAttribute(
      'href',
      'tel:112'
    );

    const safe = screen.getByRole('button', {
      name: /hold to confirm you’re safe/i,
    });
    fireEvent.keyDown(safe, { key: 'Enter' });
    expect(
      await screen.findByRole(
        'heading',
        { name: /you’re safe/i },
        { timeout: 4000 }
      )
    ).toBeInTheDocument();
  });

  it('falls back to SMS with the live location when there is no network', async () => {
    seedReadyUser();
    setPrefs({ network: 'offline' });
    const user = userEvent.setup();
    renderAt('/');

    await user.click(await screen.findByRole('button', { name: /send sos/i }));
    await user.click(await screen.findByRole('button', { name: /send now/i }));

    expect(
      await screen.findByText(/no internet — sms sent/i)
    ).toBeInTheDocument();
    const sms = screen.getByRole('link', { name: /send again/i });
    expect(sms.getAttribute('href')).toMatch(
      /^sms:\+919000000001,\+919000000002/
    );
    await waitFor(() => {
      expect(
        decodeURIComponent(
          screen
            .getByRole('link', { name: /send again/i })
            .getAttribute('href') ?? ''
        )
      ).toContain('maps.google.com/?q=12.93520,77.62450');
    });
    expect(sms).toBeInTheDocument();
  });

  it('bystander mode: one tap sends an ambulance, then triage leads to the CPR coach', async () => {
    seedReadyUser();
    const user = userEvent.setup();
    renderAt('/help-someone');

    expect(
      await screen.findByText(/you’re protected by law/i)
    ).toBeInTheDocument();
    await user.click(
      await screen.findByRole('button', { name: /send ambulance here/i })
    );

    await user.click(await screen.findByRole('button', { name: 'No' }));
    expect(
      await screen.findByRole('heading', { name: /breathing normally/i })
    ).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'No' }));
    expect(
      await screen.findByRole('heading', { name: /push hard & fast/i })
    ).toBeInTheDocument();
  });

  it('shows a scannable Medical ID', async () => {
    seedReadyUser();
    renderAt('/medical');
    expect(
      await screen.findByRole('img', { name: /medical id qr code/i })
    ).toBeInTheDocument();
    expect(await screen.findByText('B+')).toBeInTheDocument();
  });

  it('lists real nearby emergency help and national helplines', async () => {
    seedReadyUser();
    renderAt('/nearby');
    expect((await screen.findAllByText(/st\. john/i)).length).toBeGreaterThan(
      0
    );
    expect(screen.getByRole('link', { name: /^108/ })).toHaveAttribute(
      'href',
      'tel:108'
    );
  });

  it('practice drill rehearses SOS without sending anything', async () => {
    seedReadyUser();
    const user = userEvent.setup();
    renderAt('/');
    await user.click(
      await screen.findByRole('button', { name: /practice sos/i })
    );
    await user.click(
      await screen.findByRole('button', { name: /start practice/i })
    );
    const drill = screen.getByRole('dialog', { name: /practice drill/i });
    await user.click(
      await within(drill).findByRole(
        'button',
        { name: 'SOS' },
        { timeout: 3000 }
      )
    );
    await user.click(
      await within(drill).findByRole('button', { name: /^cancel$/i })
    );
    expect(
      await screen.findByText(/nobody was disturbed/i)
    ).toBeInTheDocument();
    // No real SOS was started.
    expect(screen.queryByText(/sos live/i)).not.toBeInTheDocument();
  });
});
