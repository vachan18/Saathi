import { ArrowRight, PlayCircle, ShieldCheck, Users } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { APP_ROUTES } from '@/lib/routes';

export function LandingPage() {
  useDocumentTitle('Welcome');
  const navigate = useNavigate();

  return (
    <div className="space-y-8 py-4 sm:py-8">
      <section className="rounded-[var(--radius-xl)] bg-navy px-6 py-10 text-white shadow-card sm:px-10 sm:py-12">
        <Badge
          tone="emergency"
          className="border-none bg-emergency-red/20 text-white"
        >
          PS-1 • Emergency Help in 30 Seconds
        </Badge>
        <h1 className="mt-4 text-3xl font-bold tracking-tight sm:text-4xl">
          SAATHI 30
        </h1>
        <p className="mt-2 max-w-xl text-base text-secondary sm:text-lg">
          Your emergency. One action. A network of help.
        </p>
        <p className="mt-4 max-w-2xl text-sm leading-relaxed text-white/80">
          Application shell ready for Phase 02 feature development. Choose your
          starting view below to explore the readiness hub, Digital Emergency
          Passport, Trusted Circle, or Rescue Simulator.
        </p>

        <div className="mt-8 flex flex-col gap-3 sm:flex-row">
          <Button
            variant="emergency"
            size="lg"
            onClick={() => {
              void navigate(APP_ROUTES.hub);
            }}
            leftIcon={<ArrowRight className="h-5 w-5" aria-hidden="true" />}
          >
            Open Readiness Hub
          </Button>
          <Button
            variant="secondary"
            size="lg"
            onClick={() => {
              void navigate(APP_ROUTES.simulator);
            }}
            leftIcon={<PlayCircle className="h-5 w-5" aria-hidden="true" />}
          >
            Preview Simulator Shell
          </Button>
        </div>
      </section>

      <section
        aria-label="Role entry overview"
        className="grid gap-4 sm:grid-cols-3"
      >
        <Card>
          <ShieldCheck
            className="h-6 w-6 text-emergency-red"
            aria-hidden="true"
          />
          <h2 className="mt-3 text-base font-semibold text-navy">
            Person in Distress
          </h2>
          <p className="mt-1 text-sm text-secondary-accessible">
            Zero-Think Mode, Silent Rescue, and 30-second Rescue Orbit dispatch.
          </p>
        </Card>

        <Card>
          <Users className="h-6 w-6 text-success-green" aria-hidden="true" />
          <h2 className="mt-3 text-base font-semibold text-navy">
            Trusted Contact
          </h2>
          <p className="mt-1 text-sm text-secondary-accessible">
            Live Location Confidence, Rescue Timeline, and scoped Passport view.
          </p>
        </Card>

        <Card>
          <PlayCircle className="h-6 w-6 text-info-blue" aria-hidden="true" />
          <h2 className="mt-3 text-base font-semibold text-navy">
            Nearby Helper
          </h2>
          <p className="mt-1 text-sm text-secondary-accessible">
            Proximity alerts, 10-second Rescue Relay handoffs, and safe arrival.
          </p>
        </Card>
      </section>
    </div>
  );
}
