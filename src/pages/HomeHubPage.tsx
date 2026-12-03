import { useState } from 'react';
import {
  FileHeart,
  MapPin,
  PlayCircle,
  Radio,
  ShieldAlert,
  Users,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Dialog } from '@/components/ui/Dialog';
import { SwitchField } from '@/components/ui/FormField';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { APP_ROUTES } from '@/lib/routes';

export function HomeHubPage() {
  useDocumentTitle('Readiness Hub');
  const navigate = useNavigate();
  const [silentArmed, setSilentArmed] = useState(false);
  const [isShellDialogOpen, setIsShellDialogOpen] = useState(false);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-navy">
            Readiness Hub
          </h1>
          <p className="mt-1 text-sm text-secondary-accessible">
            Screen S-02 shell — Living Interface &amp; quick setup entry points.
          </p>
        </div>
        <Badge
          tone="success"
          icon={<MapPin className="h-3.5 w-3.5" aria-hidden="true" />}
        >
          Location Ready (Shell)
        </Badge>
      </div>

      <Card surface="dark" className="text-center">
        <p className="text-[11px] font-semibold tracking-widest text-secondary uppercase">
          Living Interface • Pulse UX
        </p>
        <div className="mx-auto my-6 flex h-36 w-36 items-center justify-center rounded-full bg-emergency-red/15">
          <button
            type="button"
            onClick={() => {
              setIsShellDialogOpen(true);
            }}
            aria-label="SOS trigger shell preview"
            className="animate-saathi-pulse flex h-28 w-28 flex-col items-center justify-center rounded-full bg-emergency-red text-white shadow-sos-glow transition-transform hover:scale-105 focus-visible:outline-white"
          >
            <ShieldAlert className="h-8 w-8" aria-hidden="true" />
            <span className="mt-1 text-sm font-bold tracking-wide">SOS</span>
          </button>
        </div>
        <p className="mx-auto max-w-md text-sm text-white/80">
          Emergency trigger workflow will be wired in Phase 02. Tap SOS to
          preview the accessible dialog shell.
        </p>
      </Card>

      <SwitchField
        label="Silent Rescue Pre-Arm (Shell)"
        description="Suppresses audible alerts and switches to a covert interface when active."
        checked={silentArmed}
        onCheckedChange={setSilentArmed}
      />

      <section
        aria-label="Quick setup shortcuts"
        className="grid gap-4 sm:grid-cols-3"
      >
        <Card padding="compact" className="flex flex-col justify-between gap-4">
          <div>
            <FileHeart
              className="h-5 w-5 text-emergency-red"
              aria-hidden="true"
            />
            <h2 className="mt-2 text-base font-semibold text-navy">
              Emergency Passport
            </h2>
            <p className="mt-1 text-sm text-secondary-accessible">
              Medical summary, blood group, and allergies.
            </p>
          </div>
          <Button
            variant="secondary"
            size="sm"
            fullWidth
            onClick={() => {
              void navigate(APP_ROUTES.passport);
            }}
          >
            Open Passport
          </Button>
        </Card>

        <Card padding="compact" className="flex flex-col justify-between gap-4">
          <div>
            <Users className="h-5 w-5 text-success-green" aria-hidden="true" />
            <h2 className="mt-2 text-base font-semibold text-navy">
              Trusted Circle
            </h2>
            <p className="mt-1 text-sm text-secondary-accessible">
              Configure prioritized Inner Orbit contacts.
            </p>
          </div>
          <Button
            variant="secondary"
            size="sm"
            fullWidth
            onClick={() => {
              void navigate(APP_ROUTES.contacts);
            }}
          >
            Manage Circle
          </Button>
        </Card>

        <Card padding="compact" className="flex flex-col justify-between gap-4">
          <div>
            <PlayCircle className="h-5 w-5 text-info-blue" aria-hidden="true" />
            <h2 className="mt-2 text-base font-semibold text-navy">
              Rescue Simulator
            </h2>
            <p className="mt-1 text-sm text-secondary-accessible">
              Rehearse the 30-second PS-1 flow safely.
            </p>
          </div>
          <Button
            variant="primary"
            size="sm"
            fullWidth
            onClick={() => {
              void navigate(APP_ROUTES.simulator);
            }}
          >
            Launch Shell
          </Button>
        </Card>
      </section>

      <Dialog
        isOpen={isShellDialogOpen}
        onClose={() => {
          setIsShellDialogOpen(false);
        }}
        title="SOS Workflow Reserved for Phase 02"
        description="This accessible dialog confirms the Phase 01 UI shell is wired."
      >
        <div className="space-y-4">
          <div className="flex items-center gap-3 rounded-[var(--radius-md)] bg-background p-3 text-sm text-navy">
            <Radio
              className="h-5 w-5 shrink-0 text-emergency-red"
              aria-hidden="true"
            />
            <span>
              Silent Rescue pre-arm state:{' '}
              <strong>{silentArmed ? 'Enabled' : 'Disabled'}</strong>
            </span>
          </div>
          <div className="flex justify-end gap-2">
            <Button
              variant="secondary"
              onClick={() => {
                setIsShellDialogOpen(false);
              }}
            >
              Close
            </Button>
          </div>
        </div>
      </Dialog>
    </div>
  );
}
