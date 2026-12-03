import { useState } from 'react';
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  Copy,
  MessageSquareWarning,
  PhoneCall,
  WifiOff,
} from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import {
  buildOfflineSmsMessage,
  buildSmsFallbackHref,
} from '@/lib/adapters/notificationAdapter';
import type {
  EmergencyType,
  LocationSnapshot,
  SmsFallbackState,
  TrustedContact,
} from '@/types/emergency';

export interface NetworkFailureBannerProps {
  readonly emergencyType: EmergencyType;
  readonly bystanderMode: boolean;
  readonly location: LocationSnapshot | null;
  readonly manualLandmark?: string;
  readonly contacts: readonly TrustedContact[];
  readonly surface?: 'light' | 'dark';
  readonly isSimulated?: boolean;
}

const SMS_STATE_META: Record<
  SmsFallbackState,
  {
    readonly label: string;
    readonly detail: string;
    readonly tone: 'info' | 'warning' | 'success' | 'emergency' | 'neutral';
  }
> = {
  prepared: {
    label: 'SMS Prepared',
    detail: 'Prefilled emergency SMS is ready. Not yet sent.',
    tone: 'info',
  },
  handed_off: {
    label: 'Handed Off to SMS App',
    detail:
      'Opened device SMS composer. Delivery is NOT confirmed until you send it.',
    tone: 'warning',
  },
  confirmed: {
    label: 'SMS Confirmed by User',
    detail: 'You confirmed the fallback SMS was sent from your device.',
    tone: 'success',
  },
  failed: {
    label: 'SMS Composer Unavailable',
    detail:
      'Could not open SMS composer. Copy the message below or call 112 directly.',
    tone: 'emergency',
  },
  simulated: {
    label: 'SMS Simulated',
    detail: '[SIMULATED] No real SMS was sent.',
    tone: 'neutral',
  },
};

export function NetworkFailureBanner({
  emergencyType,
  bystanderMode,
  location,
  manualLandmark,
  contacts,
  surface = 'light',
  isSimulated = false,
}: NetworkFailureBannerProps) {
  const [copied, setCopied] = useState(false);
  const [smsState, setSmsState] = useState<SmsFallbackState>(
    isSimulated ? 'simulated' : 'prepared'
  );

  const smsMessage = buildOfflineSmsMessage({
    emergencyType,
    bystanderMode,
    location,
    manualLandmark,
  });
  const smsHref = buildSmsFallbackHref(contacts, smsMessage);
  const isDark = surface === 'dark';
  const smsMeta = SMS_STATE_META[smsState];

  const handleOpenSmsComposer = () => {
    if (isSimulated) {
      setSmsState('simulated');
      return;
    }
    setSmsState('handed_off');
  };

  const handleCopy = async () => {
    if (
      typeof navigator === 'undefined' ||
      !('clipboard' in navigator) ||
      typeof navigator.clipboard.writeText !== 'function'
    ) {
      return;
    }
    try {
      await navigator.clipboard.writeText(smsMessage);
      setCopied(true);
      window.setTimeout(() => {
        setCopied(false);
      }, 2500);
    } catch {
      // Clipboard may be blocked; user can still use 112 or SMS link.
    }
  };

  return (
    <Card
      role="alert"
      surface={surface}
      className={
        isDark
          ? 'border-warning-amber/60 bg-warning-amber/15 text-white'
          : 'border-warning-amber/40 bg-warning-amber-tint text-navy'
      }
    >
      <div className="flex items-start gap-3">
        <WifiOff
          className={
            isDark
              ? 'mt-0.5 h-5 w-5 shrink-0 text-amber-300'
              : 'mt-0.5 h-5 w-5 shrink-0 text-warning-amber'
          }
          aria-hidden="true"
        />
        <div className="flex-1 space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-base font-semibold">
              Network Unavailable — Offline Mode
            </h2>
            <Badge tone={smsMeta.tone}>{smsMeta.label}</Badge>
          </div>

          <p
            className={
              isDark ? 'text-sm text-white/90' : 'text-sm text-navy/90'
            }
          >
            Internet connection is offline. Automatic push alerts were{' '}
            <strong>NOT delivered</strong>. Use one of the offline alternatives
            below:
          </p>

          <p
            className={
              isDark
                ? 'rounded-[var(--radius-sm)] bg-navy/60 px-3 py-2 text-xs text-white/90'
                : 'rounded-[var(--radius-sm)] bg-white/80 px-3 py-2 text-xs text-navy'
            }
          >
            {smsMeta.detail}
          </p>

          <div className="flex flex-wrap gap-2 pt-1">
            <a
              href="tel:112"
              className="inline-flex min-h-11 items-center gap-2 rounded-[var(--radius-md)] bg-emergency-red px-4 py-2 text-sm font-semibold text-white hover:bg-emergency-red-hover"
            >
              <PhoneCall className="h-4 w-4" aria-hidden="true" />
              <span>Call 112</span>
            </a>

            <a
              href={smsHref}
              onClick={handleOpenSmsComposer}
              className={
                isDark
                  ? 'inline-flex min-h-11 items-center gap-2 rounded-[var(--radius-md)] border border-navy-border bg-navy px-4 py-2 text-sm font-semibold text-white hover:bg-navy-elevated'
                  : 'inline-flex min-h-11 items-center gap-2 rounded-[var(--radius-md)] border border-border-light bg-white px-4 py-2 text-sm font-semibold text-navy hover:bg-background'
              }
            >
              <MessageSquareWarning className="h-4 w-4" aria-hidden="true" />
              <span>Open SMS Fallback</span>
            </a>

            <Button
              variant="secondary"
              size="sm"
              onClick={() => {
                void handleCopy();
              }}
              leftIcon={
                copied ? (
                  <Check className="h-4 w-4 text-success-green" />
                ) : (
                  <Copy className="h-4 w-4" aria-hidden="true" />
                )
              }
            >
              {copied ? 'Copied Message' : 'Copy Offline Message'}
            </Button>
          </div>

          {smsState === 'handed_off' ? (
            <div className="flex flex-wrap gap-2 pt-1">
              <Button
                variant="success"
                size="sm"
                onClick={() => {
                  setSmsState('confirmed');
                }}
                leftIcon={
                  <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                }
              >
                Confirm SMS Sent
              </Button>
              <Button
                variant="secondary"
                size="sm"
                onClick={() => {
                  setSmsState('failed');
                }}
                leftIcon={
                  <AlertTriangle className="h-4 w-4" aria-hidden="true" />
                }
              >
                SMS Failed / Not Supported
              </Button>
            </div>
          ) : null}
        </div>
      </div>
    </Card>
  );
}
