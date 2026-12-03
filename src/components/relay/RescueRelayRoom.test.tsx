import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { RescueRelayRoom } from '@/components/relay/RescueRelayRoom';
import { createRescueRelayService } from '@/services/rescueRelayService';

describe('RescueRelayRoom UI', () => {
  it('allows registering participants, creating tasks, accepting as helper, and blocks unauthorized creation', async () => {
    const user = userEvent.setup();
    const service = createRescueRelayService();

    render(
      <RescueRelayRoom incidentId="INC-UI-1" contacts={[]} service={service} />
    );

    await waitFor(() => {
      expect(
        screen.getByRole('heading', { name: /rescue relay room/i })
      ).toBeInTheDocument();
    });

    // Register a helper
    await user.type(screen.getByLabelText(/add participant/i), 'Dr. Rao');
    await user.click(screen.getByRole('button', { name: /^register$/i }));

    await waitFor(() => {
      expect(screen.getByText(/dr\. rao • helper/i)).toBeInTheDocument();
    });

    // Victim creates a task
    await user.type(
      screen.getByLabelText(/task title/i),
      'Bring oxygen cylinder'
    );
    await user.click(screen.getByRole('button', { name: /offer task/i }));

    await waitFor(() => {
      expect(screen.getByText('Bring oxygen cylinder')).toBeInTheDocument();
    });

    // Switch acting actor to Dr. Rao (helper)
    const actingSelect = screen.getByLabelText(/acting as/i);
    const helperOption = within(actingSelect).getByRole('option', {
      name: /dr\. rao/i,
    });
    await user.selectOptions(
      actingSelect,
      (helperOption as HTMLOptionElement).value
    );

    // Helper accepts, starts, and completes the task
    await user.click(screen.getByRole('button', { name: /accept task/i }));
    await waitFor(() => {
      expect(screen.getByText('Accepted')).toBeInTheDocument();
    });

    await user.click(screen.getByRole('button', { name: /start progress/i }));
    await waitFor(() => {
      expect(screen.getByText('In Progress')).toBeInTheDocument();
    });

    await user.click(screen.getByRole('button', { name: /complete task/i }));
    await waitFor(() => {
      expect(screen.getByText('Completed')).toBeInTheDocument();
    });

    // Helper attempting to create a task is rejected with RBAC alert
    await user.type(screen.getByLabelText(/task title/i), 'Unauthorized');
    await user.click(screen.getByRole('button', { name: /offer task/i }));

    await waitFor(() => {
      expect(screen.getByRole('alert')).toHaveTextContent(
        /not permitted to create tasks/i
      );
    });
  });

  it('supports task assignment, cancellation, and room resynchronization', async () => {
    const user = userEvent.setup();
    const service = createRescueRelayService();

    render(
      <RescueRelayRoom incidentId="INC-UI-2" contacts={[]} service={service} />
    );

    await waitFor(() => {
      expect(
        screen.getByRole('heading', { name: /rescue relay room/i })
      ).toBeInTheDocument();
    });

    await user.type(screen.getByLabelText(/add participant/i), 'Asha');
    await user.click(screen.getByRole('button', { name: /^register$/i }));
    await waitFor(() => {
      expect(screen.getByText(/asha • helper/i)).toBeInTheDocument();
    });

    await user.type(screen.getByLabelText(/task title/i), 'Meet at Gate 1');
    await user.click(screen.getByRole('button', { name: /offer task/i }));
    await waitFor(() => {
      expect(screen.getByText('Meet at Gate 1')).toBeInTheDocument();
    });

    await user.click(screen.getByRole('button', { name: /^assign$/i }));
    await waitFor(() => {
      expect(screen.getByText('Assigned to: Asha')).toBeInTheDocument();
    });

    await user.click(screen.getByRole('button', { name: /^cancel$/i }));
    await waitFor(() => {
      expect(screen.getByText('Cancelled')).toBeInTheDocument();
    });

    await user.click(screen.getByRole('button', { name: /resync room/i }));
    await waitFor(() => {
      expect(screen.getByText(/version \d+/i)).toBeInTheDocument();
    });
  });
});
