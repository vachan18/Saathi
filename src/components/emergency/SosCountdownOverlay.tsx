import { AlertOctagon, Send, ShieldAlert, XCircle } from 'lucide-react';
import { m } from 'motion/react';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { SelectField } from '@/components/ui/FormField';
import { EMERGENCY_TYPE_LABELS, getLocalizedStrings } from '@/lib/i18n';
import {
  MOTION_DURATION,
  MOTION_EASE,
  scaleOverlayVariants,
} from '@/lib/motion';
import { isValidEmergencyType } from '@/lib/validation';
import type {
  EmergencyType,
  IncidentSession,
  LanguageCode,
} from '@/types/emergency';

export interface SosCountdownOverlayProps {
  readonly incident: IncidentSession;
  readonly language: LanguageCode;
  readonly onCancel: () => void;
  readonly onSendNow: () => void;
  readonly onChangeEmergencyType: (type: EmergencyType) => void;
}

const EMERGENCY_TYPE_OPTIONS = (
  Object.keys(EMERGENCY_TYPE_LABELS) as EmergencyType[]
).map((key) => ({
  value: key,
  label: EMERGENCY_TYPE_LABELS[key].label,
}));

export function SosCountdownOverlay({
  incident,
  language,
  onCancel,
  onSendNow,
  onChangeEmergencyType,
}: SosCountdownOverlayProps) {
  if (incident.status !== 'countdown') {
    return null;
  }

  const strings = getLocalizedStrings(language);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="sos-countdown-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-navy/95 p-4 text-white backdrop-blur-xs"
    >
      <m.div
        variants={scaleOverlayVariants}
        initial="hidden"
        animate="visible"
        exit="exit"
        className="w-full max-w-md space-y-6 rounded-[var(--radius-xl)] border border-navy-border bg-navy-elevated p-6 text-center shadow-2xl"
      >
        <div className="flex flex-wrap items-center justify-center gap-2">
          <Badge
            tone="emergency"
            icon={<ShieldAlert className="h-3.5 w-3.5" aria-hidden="true" />}
          >
            SOS Activating
          </Badge>
          {incident.bystanderMode ? (
            <Badge tone="info">Bystander Mode</Badge>
          ) : null}
        </div>

        <div aria-live="assertive" className="space-y-2">
          <h2 id="sos-countdown-title" className="text-2xl font-bold">
            Sending Emergency Alert in {String(incident.countdownRemainingSec)}s
          </h2>
          <p className="text-sm text-secondary">
            Zero alerts have been sent yet. Tap Cancel if this was accidental.
          </p>
        </div>

        <div
          aria-hidden="true"
          className="mx-auto flex h-28 w-28 items-center justify-center rounded-full border-4 border-emergency-red bg-emergency-red/15 font-mono text-5xl font-bold tabular-nums text-white shadow-sos-glow"
        >
          <m.span
            key={incident.countdownRemainingSec}
            initial={{ scale: 1.12, opacity: 0.75 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{
              duration: MOTION_DURATION.fast,
              ease: MOTION_EASE.decelerate,
            }}
          >
            {String(incident.countdownRemainingSec)}
          </m.span>
        </div>

        <div className="text-left">
          <SelectField
            label="Emergency Type"
            options={EMERGENCY_TYPE_OPTIONS}
            value={incident.emergencyType}
            onChange={(event) => {
              const nextValue = event.target.value;
              if (isValidEmergencyType(nextValue)) {
                onChangeEmergencyType(nextValue);
              }
            }}
            className="border-navy-border bg-navy text-white"
          />
        </div>

        <div className="space-y-3 pt-1">
          <Button
            variant="emergency"
            size="lg"
            fullWidth
            onClick={onSendNow}
            leftIcon={<Send className="h-5 w-5" aria-hidden="true" />}
          >
            {strings.sendNowLabel}
          </Button>
          <Button
            variant="secondary"
            size="lg"
            fullWidth
            onClick={onCancel}
            leftIcon={<XCircle className="h-5 w-5" aria-hidden="true" />}
          >
            {strings.cancelSosLabel}
          </Button>
        </div>

        <p className="flex items-center justify-center gap-1.5 text-xs text-secondary">
          <AlertOctagon className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Session {incident.id}</span>
        </p>
      </m.div>
    </div>
  );
}
