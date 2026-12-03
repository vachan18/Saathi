import { PlayCircle } from 'lucide-react';
import { Card } from '@/components/ui/Card';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { FocusedShellLayout } from '@/layouts/FocusedShellLayout';

export function SimulatorPage() {
  useDocumentTitle('Rescue Simulator');

  return (
    <FocusedShellLayout title="Rescue Simulator" badgeText="Simulation Shell">
      <Card surface="dark" className="text-center">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-info-blue/20 text-white">
          <PlayCircle className="h-7 w-7" aria-hidden="true" />
        </div>
        <h1 className="mt-4 text-2xl font-bold tracking-tight">
          Rescue Simulator Shell (S-12)
        </h1>
        <p className="mx-auto mt-2 max-w-md text-sm text-secondary">
          High-contrast focused layout ready for the 30-second PS-1 simulation
          engine. Zero real-world alerts are ever dispatched from this view.
        </p>
      </Card>
    </FocusedShellLayout>
  );
}
