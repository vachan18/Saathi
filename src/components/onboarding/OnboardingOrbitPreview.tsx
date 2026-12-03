import { useState } from 'react';
import {
  CheckCircle2,
  LocateFixed,
  MapPinOff,
  Shield,
  Users,
} from 'lucide-react';
import type { LocationState, TrustedContact } from '@/types/emergency';
import { cn } from '@/utils/cn';

export interface OnboardingOrbitPreviewProps {
  readonly locationState: LocationState;
  readonly contacts: readonly TrustedContact[];
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) {
    return '?';
  }
  const first = parts[0]?.[0] ?? '';
  const second = parts.length > 1 ? (parts[1]?.[0] ?? '') : '';
  return `${first}${second}`.toUpperCase();
}

/**
 * Interactive Rescue Orbit preview for onboarding.
 * Reflects only real user location permission and user-added trusted contacts.
 * Never invents active responders.
 */
export function OnboardingOrbitPreview({
  locationState,
  contacts,
}: OnboardingOrbitPreviewProps) {
  const [selectedId, setSelectedId] = useState<string>('center');

  const visibleContacts = contacts.slice(0, 5);
  const selectedContact =
    selectedId === 'center'
      ? null
      : (visibleContacts.find((c) => c.id === selectedId) ?? null);

  const isGpsGranted = locationState.permission === 'granted';
  const isGpsDenied = locationState.permission === 'denied';

  const centerRingStroke = isGpsGranted
    ? '#16A37A'
    : isGpsDenied
      ? '#F04444'
      : '#8B9BB0';

  const centerStatusLabel = isGpsGranted
    ? 'GPS Ready'
    : isGpsDenied
      ? 'GPS Denied (Landmark fallback available)'
      : 'Location Not Checked Yet';

  // Position added contacts evenly along Inner Orbit (radius 74 around 150,150 in 300x300 viewBox)
  const positionedContacts = visibleContacts.map((contact, index) => {
    const angleDeg = -90 + (index * 360) / Math.max(visibleContacts.length, 1);
    const angleRad = (angleDeg * Math.PI) / 180;
    const radius = 74;
    const x = 150 + radius * Math.cos(angleRad);
    const y = 150 + radius * Math.sin(angleRad);
    return {
      contact,
      x,
      y,
      xPercent: (x / 300) * 100,
      yPercent: (y / 300) * 100,
    };
  });

  return (
    <div className="rounded-[20px] border border-navy-border bg-navy-elevated/80 p-5">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Shield className="h-4 w-4 text-emergency-red" aria-hidden="true" />
          <span className="text-xs font-semibold tracking-tight text-white">
            Your Rescue Orbit
          </span>
        </div>
        <span className="rounded-full border border-navy-border bg-navy px-2.5 py-0.5 text-[11px] font-medium text-secondary">
          {visibleContacts.length === 0
            ? 'Standby'
            : `${String(visibleContacts.length)} in Inner Orbit`}
        </span>
      </div>

      {/* Interactive SVG + Node Canvas */}
      <div className="relative mx-auto my-4 aspect-square w-full max-w-[260px]">
        <svg
          viewBox="0 0 300 300"
          className="h-full w-full select-none"
          aria-hidden="true"
        >
          <defs>
            <radialGradient id="onboard-orbit-glow" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="rgba(240, 68, 68, 0.2)" />
              <stop offset="60%" stopColor="rgba(22, 163, 122, 0.06)" />
              <stop offset="100%" stopColor="rgba(16, 27, 45, 0)" />
            </radialGradient>
          </defs>

          <circle cx="150" cy="150" r="142" fill="url(#onboard-orbit-glow)" />

          {/* Subtle Radar Crosshairs */}
          <line
            x1="20"
            y1="150"
            x2="280"
            y2="150"
            stroke="#24344D"
            strokeOpacity="0.6"
            strokeWidth="1"
          />
          <line
            x1="150"
            y1="20"
            x2="150"
            y2="280"
            stroke="#24344D"
            strokeOpacity="0.6"
            strokeWidth="1"
          />

          {/* Outer Orbit Ring (Nearby Helpers — Standby until SOS) */}
          <circle
            cx="150"
            cy="150"
            r="122"
            fill="none"
            stroke="#24344D"
            strokeWidth="1.25"
            strokeDasharray="4 4"
          />
          <text
            x="150"
            y="22"
            textAnchor="middle"
            fill="#8B9BB0"
            fontSize="9"
            fontWeight="500"
          >
            Outer Orbit (Standby until SOS)
          </text>

          {/* Inner Orbit Ring (Trusted Contacts) */}
          <circle
            cx="150"
            cy="150"
            r="74"
            fill="none"
            stroke={visibleContacts.length > 0 ? '#16A37A' : '#334866'}
            strokeOpacity={visibleContacts.length > 0 ? 0.7 : 1}
            strokeWidth="1.5"
            strokeDasharray={visibleContacts.length > 0 ? undefined : '4 4'}
            className="transition-colors duration-[var(--motion-duration-moderate)] ease-[var(--motion-ease-standard)]"
          />

          {/* Connection lines only to actual user-added contacts */}
          {positionedContacts.map((item) => (
            <line
              key={`line-${item.contact.id}`}
              x1="150"
              y1="150"
              x2={item.x}
              y2={item.y}
              stroke="#16A37A"
              strokeOpacity="0.7"
              strokeWidth="1.75"
              strokeDasharray="4 3"
            />
          ))}

          {/* Center GPS Confidence Halo */}
          <circle
            cx="150"
            cy="150"
            r="29"
            fill="none"
            stroke={centerRingStroke}
            strokeWidth="2"
            strokeDasharray={isGpsGranted ? undefined : '3 3'}
            className="transition-colors duration-[var(--motion-duration-moderate)] ease-[var(--motion-ease-standard)]"
          />
        </svg>

        {/* Interactive Center Node (You) */}
        <button
          type="button"
          onClick={() => {
            setSelectedId('center');
          }}
          aria-pressed={selectedId === 'center'}
          aria-label={`YOU — center node, ${centerStatusLabel}`}
          style={{ left: '50%', top: '50%' }}
          className={cn(
            'absolute flex h-12 w-12 -translate-x-1/2 -translate-y-1/2 flex-col items-center justify-center rounded-full border-2 bg-navy text-white transition-[transform,border-color,box-shadow] duration-[var(--motion-duration-fast)] ease-[var(--motion-ease-standard)] hover:scale-105 focus-visible:outline-white',
            isGpsGranted
              ? 'border-success-green shadow-safe-glow'
              : isGpsDenied
                ? 'border-emergency-red'
                : 'border-secondary/60',
            selectedId === 'center' && 'ring-2 ring-white/40'
          )}
        >
          {isGpsDenied ? (
            <MapPinOff
              className="h-4 w-4 text-emergency-red"
              aria-hidden="true"
            />
          ) : (
            <LocateFixed
              className={cn(
                'h-4 w-4',
                isGpsGranted ? 'text-success-green' : 'text-secondary'
              )}
              aria-hidden="true"
            />
          )}
          <span className="mt-0.5 text-[9px] font-bold tracking-wide">YOU</span>
        </button>

        {/* Actual User-Added Trusted Contact Nodes */}
        {positionedContacts.map((item) => {
          const isSelected = selectedId === item.contact.id;
          return (
            <button
              key={item.contact.id}
              type="button"
              onClick={() => {
                setSelectedId(item.contact.id);
              }}
              aria-pressed={isSelected}
              aria-label={`${item.contact.name}, Trusted Contact, Standby`}
              style={{
                left: `${String(item.xPercent)}%`,
                top: `${String(item.yPercent)}%`,
              }}
              className={cn(
                'animate-saathi-fade-up absolute flex h-10 w-10 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border-2 border-success-green bg-navy text-xs font-bold text-white shadow-safe-glow transition-transform duration-[var(--motion-duration-fast)] ease-[var(--motion-ease-standard)] hover:scale-110 focus-visible:outline-white',
                isSelected && 'ring-2 ring-white ring-offset-2 ring-offset-navy'
              )}
            >
              {getInitials(item.contact.name)}
            </button>
          );
        })}
      </div>

      {/* Honest Telemetry Readout */}
      <div
        aria-live="polite"
        className="rounded-[12px] border border-navy-border bg-navy px-3.5 py-2.5 text-xs"
      >
        {selectedContact ? (
          <div className="flex items-center justify-between gap-2">
            <div>
              <p className="font-semibold text-white">{selectedContact.name}</p>
              <p className="text-secondary">
                {selectedContact.relationship} — Inner Orbit (Standby)
              </p>
            </div>
            <CheckCircle2
              className="h-4 w-4 shrink-0 text-success-green"
              aria-hidden="true"
            />
          </div>
        ) : (
          <div className="flex items-center justify-between gap-2">
            <div>
              <p className="font-semibold text-white">Your Readiness Node</p>
              <p className="text-secondary">{centerStatusLabel}</p>
            </div>
            <Users
              className="h-4 w-4 shrink-0 text-secondary"
              aria-hidden="true"
            />
          </div>
        )}
      </div>
    </div>
  );
}
