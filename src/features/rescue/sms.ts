import { EMERGENCY_TYPE_LABELS } from '@/lib/i18n';
import type { LatLng } from '@/lib/geo/geoMath';
import type { EmergencyType, TrustedContact } from '@/types/emergency';

export interface SosSmsInput {
  readonly name: string;
  readonly emergencyType: EmergencyType;
  readonly bystander: boolean;
  readonly location: LatLng | null;
  readonly accuracyMeters: number | null;
  readonly address: string | null;
  readonly battery: number | null;
  readonly at: Date;
}

/**
 * Plain-text SOS that works on any phone over 2G/SMS — no app, no data.
 * Location goes first so it survives truncation on old handsets.
 */
export function buildSosSms(input: SosSmsInput): string {
  const who = input.bystander ? 'Someone near me' : input.name;
  const type = EMERGENCY_TYPE_LABELS[input.emergencyType].label;
  const loc = input.location
    ? `maps.google.com/?q=${input.location.lat.toFixed(5)},${input.location.lng.toFixed(5)}`
    : 'location unavailable';
  const parts = [
    `SOS ${who} needs help (${type}).`,
    loc +
      (input.accuracyMeters !== null
        ? ` ±${String(Math.round(input.accuracyMeters))}m`
        : ''),
    input.address ? `Near ${input.address}.` : null,
    input.battery !== null
      ? `Batt ${String(Math.round(input.battery * 100))}%.`
      : null,
    `${input.at.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', hour12: false })} -Saathi`,
  ];
  return parts.filter((p): p is string => Boolean(p)).join(' ');
}

export function smsHref(
  contacts: readonly TrustedContact[],
  body: string
): string {
  const to = contacts.map((c) => c.phone).join(',');
  return `sms:${to}?&body=${encodeURIComponent(body)}`;
}
