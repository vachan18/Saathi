import { useState } from 'react';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { Button } from '@/components/ui/Button';
import { Dialog } from '@/components/ui/Dialog';
import { SelectField, SwitchField, TextField } from '@/components/ui/FormField';
import { ToastBanner } from '@/components/ui/Toast';

describe('UI Primitives', () => {
  it('renders Button with accessible busy and disabled states when loading', () => {
    render(
      <Button variant="emergency" isLoading>
        Dispatching
      </Button>
    );

    const button = screen.getByRole('button', { name: /dispatching/i });
    expect(button).toBeDisabled();
    expect(button).toHaveAttribute('aria-busy', 'true');
  });

  it('opens Dialog with accessible role and closes on Escape', async () => {
    const user = userEvent.setup();
    const onClose = vi.fn();

    render(
      <Dialog
        isOpen
        onClose={onClose}
        title="Confirm Action"
        description="Accessible dialog description"
      >
        <p>Dialog body</p>
      </Dialog>
    );

    expect(
      screen.getByRole('dialog', { name: /confirm action/i })
    ).toBeInTheDocument();

    await user.keyboard('{Escape}');
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('wires TextField error state and SwitchField toggle accessibly', async () => {
    const user = userEvent.setup();

    function Harness() {
      const [checked, setChecked] = useState(false);
      return (
        <div>
          <TextField label="Full Name" error="Full name is required" required />
          <SwitchField
            label="Silent Mode"
            checked={checked}
            onCheckedChange={setChecked}
          />
        </div>
      );
    }

    render(<Harness />);

    const input = screen.getByLabelText(/full name/i);
    expect(input).toHaveAttribute('aria-invalid', 'true');
    expect(screen.getByRole('alert')).toHaveTextContent(
      /full name is required/i
    );

    const toggle = screen.getByRole('switch', { name: /silent mode/i });
    expect(toggle).toHaveAttribute('aria-checked', 'false');
    await user.click(toggle);
    expect(toggle).toHaveAttribute('aria-checked', 'true');
  });

  it('renders SelectField disabled/error states and ToastBanner warning dismissal', async () => {
    const user = userEvent.setup();
    const onDismiss = vi.fn();

    render(
      <div>
        <SelectField
          label="Blood Group"
          options={[{ value: 'O+', label: 'O+' }]}
          disabled
          error="Required"
        />
        <ToastBanner
          message="Network check warning"
          tone="warning"
          onDismiss={onDismiss}
        />
      </div>
    );

    const select = screen.getByLabelText(/blood group/i);
    expect(select).toBeDisabled();
    expect(select).toHaveAttribute('aria-invalid', 'true');

    expect(screen.getByText('Network check warning')).toBeInTheDocument();
    await user.click(
      screen.getByRole('button', { name: /dismiss notification/i })
    );
    expect(onDismiss).toHaveBeenCalledTimes(1);
  });
});
