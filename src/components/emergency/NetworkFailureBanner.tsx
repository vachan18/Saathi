import { useState } from 'react';
import {
  Check,
  Copy,
  MessageSquareWarning,
  PhoneCall,
  WifiOff,
} from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import {
  buildOfflineSmsMessage,
  buildSmsFallbackHref,
} from '@/lib/adapters/notificationAdapter';
import type {
  EmergencyType,
  LocationSnapshot,
  TrustedContact,
} from '@/types/emergency';

export interface NetworkFailureBannerProps {
  readonly emergencyType: EmergencyType;
  readonly bystanderMode: boolean;
  readonly location: LocationSnapshot | null;
  readonly manualLandmark?: string;
  readonly contacts: readonly TrustedContact[];
  readonly surface?: 'light' | 'dark';
}

export function NetworkFailureBanner({
  emergencyType,
  bystanderMode,
  location,
  manualLandmark,
  contacts,
  surface = 'light',
}: NetworkFailureBannerProps) {
  const [copied, setCopied] = useState(false);

  const smsMessage = buildOfflineSmsMessage({
    emergencyType,
    bystanderMode,
    location,
    manualLandmark,
  });
  const smsHref = buildSmsFallbackHref(contacts, smsMessage);
  const isDark = surface === 'dark';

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
      // Clipboard may be blocked; user can still read/use the 112/SMS links.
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
        <div className="flex-1 space-y-2">
          <h2 className="text-base font-semibold">
            Network Unavailable — Offline Mode
          </h2>
          <p
            className={
              isDark ? 'text-sm text-white/90' : 'text-sm text-navy/90'
            }
          >
            Internet connection is offline. Automatic push alerts were{' '}
            <strong>NOT delivered</strong>. Use one of the offline alternatives
            below:
          </p>

          <ul
            className={
              isDark
                ? 'list-disc space-y-1 pl-5 text-xs text-white/85'
                : 'list-disc space-y-1 pl-5 text-xs text-secondary-accessible'
            }
          >
            <li>Call national emergency number 112 directly over cellular.</li>
            <li>Send a pre-filled SMS to your Trusted Contacts.</li>
            <li>Copy your emergency message with coordinates/landmark.</li>
          </ul>

          <div className="flex flex-wrap gap-2 pt-2">
            <a
              href="tel:112"
              className="inline-flex min-h-11 items-center gap-2 rounded-[var(--radius-md)] bg-emergency-red px-4 py-2 text-sm font-semibold text-white hover:bg-emergency-red-hover"
            >
              <PhoneCall className="h-4 w-4" aria-hidden="true" />
              <span>Call 112</span>
            </a>

            <a
              href={smsHref}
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
        </div>
      </div>
    </Card>
  );
}
