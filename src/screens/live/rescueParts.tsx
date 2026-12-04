import { m } from 'motion/react';
import { encode } from 'uqr';
import { Microphone, Phone, Siren, ShareNetwork, Stop } from '@/ui/icons';
import { KIND_STYLE, formatClock } from '@/features/rescue/display';
import {
  responderStatusLabel,
  type ResponderLive,
} from '@/features/rescue/rescueNetwork';
import { useRecorder } from '@/features/safety/useRecorder';
import { useSiren } from '@/features/safety/useSiren';
import { useNow } from '@/hooks/useDeviceStatus';
import { DEMO_PASSPORT } from '@/lib/demoPersona';
import { formatDistance, formatEta } from '@/lib/geo/geoMath';
import { usePrefs } from '@/lib/prefs';
import type { IncidentSession } from '@/types/emergency';
import { haptic } from '@/ui/motion';
import { Sheet } from '@/ui/primitives';
import { RollingText } from '@/ui/RollingText';
import { cn } from '@/utils/cn';

const PLATES: Record<string, string> = {
  ambulance: 'KA 01 G 4108',
  police: 'KA 01 G 1123',
  family: 'KA 05 MK 2210',
};

export function HelpCode({ code }: { readonly code: string }) {
  return (
    <div
      className="flex shrink-0 flex-col items-center rounded-[14px] bg-white px-2.5 py-1.5 text-ink shadow-float"
      aria-label={`Help code ${code.split('').join(' ')}`}
    >
      <span className="text-[12px] font-bold text-ink-3">Help code</span>
      <span className="font-display rounded-[10px] bg-sunken px-2 text-[19px] font-extrabold tracking-[0.12em] tabular">
        {code}
      </span>
    </div>
  );
}

/** "Driver card" for the lead responder — vehicle, plate, ETA, one-tap call. */
export function ResponderHero({ r }: { readonly r: ResponderLive }) {
  const S = KIND_STYLE[r.kind];
  const moving = r.status === 'accepted' || r.status === 'en_route';
  return (
    <m.div
      layout
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      className="mt-3 rounded-[18px] bg-white p-3.5 text-ink"
    >
      <div className="flex items-center gap-3">
        <span
          className={cn(
            'relative grid size-14 shrink-0 place-items-center rounded-full',
            S.bg
          )}
        >
          <S.Icon className="size-7" weight="fill" />
        </span>
        <div className="min-w-0 flex-1">
          <p className="truncate text-[17px] font-bold">{r.name}</p>
          <p className="truncate text-[13.5px] text-ink-3">{r.subtitle}</p>
          {PLATES[r.kind] && (
            <span className="font-display mt-1 inline-block rounded-[6px] bg-plate px-1.5 py-0.5 text-[12.5px] font-bold tracking-wide text-ink ring-1 ring-ink/10">
              {PLATES[r.kind]}
            </span>
          )}
        </div>
        <div className="text-right">
          <p className="font-display text-[26px] leading-none font-extrabold tabular">
            {r.status === 'arrived' ? (
              'Here'
            ) : moving ? (
              <RollingText text={formatEta(r.etaSeconds)} />
            ) : (
              '—'
            )}
          </p>
          <p className="mt-1 text-[12.5px] text-ink-3 tabular">
            {moving
              ? formatDistance(r.distanceMeters)
              : responderStatusLabel(r)}
          </p>
        </div>
      </div>
      {r.route && (
        <div className="relative mt-3 h-1.5 overflow-hidden rounded-full bg-sunken">
          <m.div
            className="absolute inset-y-0 left-0 rounded-full bg-yellow"
            animate={{ width: `${String(Math.max(4, r.progress * 100))}%` }}
            transition={{ duration: 0.4 }}
          />
        </div>
      )}
      {r.phone && (
        <a
          href={`tel:${r.phone}`}
          className="mt-2.5 flex h-10 items-center justify-center gap-2 rounded-[12px] bg-ink text-[15px] font-bold text-yellow"
        >
          <Phone className="size-[18px]" weight="fill" /> Call{' '}
          {r.kind === 'ambulance' ? 'ambulance crew' : r.name.split(' ')[0]}
        </a>
      )}
    </m.div>
  );
}

/** "Alerting nearby help" state with a calm radar loop. */
export function SearchingCard({ count }: { readonly count: number }) {
  return (
    <div className="mt-3 flex items-center gap-4 rounded-[18px] bg-night-3 p-3.5 ring-1 ring-night-line">
      <span className="relative grid size-14 shrink-0 place-items-center">
        {[0, 1, 2].map((i) => (
          <span
            key={i}
            className="absolute inset-0 rounded-full border-2 border-yellow"
            style={{
              animation: 'var(--animate-sonar)',
              animationDelay: `${String(i * 0.8)}s`,
            }}
          />
        ))}
        <span className="size-4 rounded-full bg-yellow" />
      </span>
      <div>
        <p className="text-[16px] font-bold text-yellow">
          Alerting nearby help…
        </p>
        <p className="text-[13.5px] text-night-text-2">
          {count} responders within 2 km · 108 · Karnataka 112
        </p>
      </div>
    </div>
  );
}

/** Four big emergency actions: Call 112 · Siren · Record · Share. */
export function SafetyTiles({ sms }: { readonly sms: string }) {
  const siren = useSiren();
  const rec = useRecorder();
  const now = useNow(1000);
  const tile =
    'flex h-[64px] items-center gap-2.5 rounded-[14px] px-3 text-left ring-1';
  return (
    <div className="mt-3 grid grid-cols-2 gap-2.5">
      <a
        href="tel:112"
        onClick={() => {
          haptic(20);
        }}
        className={cn(tile, 'bg-sos/20 text-white ring-sos/40')}
      >
        <Phone className="size-6 text-white" weight="fill" />
        <span className="text-[15px] font-bold">Call 112 now</span>
      </a>
      <button
        type="button"
        onClick={siren.toggle}
        aria-pressed={siren.on}
        className={cn(
          tile,
          siren.on
            ? 'bg-yellow text-ink ring-yellow'
            : 'bg-night-3 text-white ring-night-line'
        )}
      >
        <m.span
          animate={siren.on ? { rotate: [-12, 12, -12] } : { rotate: 0 }}
          transition={{ duration: 0.4, repeat: siren.on ? Infinity : 0 }}
          className="inline-block w-fit"
        >
          <Siren
            className={cn('size-6', siren.on ? 'text-sos' : 'text-yellow')}
            weight="fill"
          />
        </m.span>
        <span className="text-[15px] font-bold">
          {siren.on ? 'Siren on · tap to stop' : 'Loud siren'}
        </span>
      </button>
      <button
        type="button"
        onClick={rec.toggle}
        aria-pressed={rec.state === 'recording'}
        className={cn(
          tile,
          rec.state === 'recording'
            ? 'bg-sos text-white ring-sos'
            : 'bg-night-3 text-white ring-night-line'
        )}
      >
        {rec.state === 'recording' ? (
          <Stop className="size-6" weight="fill" />
        ) : (
          <Microphone className="size-6 text-yellow" weight="fill" />
        )}
        <span className="text-[15px] font-bold">
          {rec.state === 'recording' && rec.startedAt !== null
            ? `Recording ${formatClock(now - rec.startedAt)}`
            : rec.state === 'saved'
              ? `Saved ${formatClock(rec.durationMs)} · on phone`
              : rec.state === 'denied'
                ? 'Mic blocked'
                : 'Record audio'}
        </span>
      </button>
      <a
        href={`https://wa.me/?text=${encodeURIComponent(sms)}`}
        target="_blank"
        rel="noreferrer"
        className={cn(tile, 'bg-night-3 text-white ring-night-line')}
      >
        <ShareNetwork className="size-6 text-yellow" weight="fill" />
        <span className="text-[15px] font-bold">Share live link</span>
      </a>
    </div>
  );
}

/** Full handover for the arriving 108 crew — closes the golden-hour loop. */
export function HandoverSheet({
  open,
  onClose,
  incident,
  helpCode,
}: {
  readonly open: boolean;
  readonly onClose: () => void;
  readonly incident: IncidentSession;
  readonly helpCode: string;
}) {
  const prefs = usePrefs();
  const p = { ...DEMO_PASSPORT, fullName: `${prefs.userName} Rao` };
  const lines = incident.timeline.map(
    (e) => `+${formatClock(e.timestamp - incident.triggeredAt)} ${e.label}`
  );
  const qr = encode(
    `SAATHI HANDOVER ${incident.id}\nPatient: ${p.fullName}, 67\nBlood ${p.bloodGroup} | Allergy ${p.allergies}\n${p.medicalInfo}\nICE ${p.emergencyContactName} ${p.emergencyContactPhone}\n${lines.slice(-6).join('\n')}`,
    { ecc: 'L', border: 0 }
  ).data;
  const cell = 132 / qr.length;
  return (
    <Sheet open={open} onClose={onClose} title="Handover to responders">
      <p className="-mt-2 text-[14.5px] text-ink-3">
        Show this to the ambulance crew. Everything they need in one look.
      </p>
      <div className="mt-4 flex gap-4 rounded-[18px] bg-surface p-4 ring-1 ring-line">
        <svg
          width="132"
          height="132"
          viewBox="0 0 132 132"
          role="img"
          aria-label="Handover QR code"
          className="shrink-0 fill-ink"
        >
          {qr.flatMap((row, y) =>
            row.map((on, x) =>
              on ? (
                <rect
                  key={`${String(x)}-${String(y)}`}
                  x={x * cell}
                  y={y * cell}
                  width={cell + 0.2}
                  height={cell + 0.2}
                />
              ) : null
            )
          )}
        </svg>
        <div className="min-w-0">
          <p className="font-display text-[20px] leading-tight font-bold">
            {p.fullName}, 67
          </p>
          <p className="mt-1 text-[14px]">
            Blood <b className="text-sos-deep">{p.bloodGroup}</b> · Allergy{' '}
            <b className="text-sos-deep">{p.allergies}</b>
          </p>
          <p className="mt-1 text-[13.5px] leading-snug text-ink-3">
            {p.medicalInfo}
          </p>
          <p className="mt-2 text-[13px] font-semibold">Help code {helpCode}</p>
        </div>
      </div>
      <p className="mt-4 mb-2 text-[13px] font-bold tracking-[0.06em] text-ink-3 uppercase">
        What happened
      </p>
      <ol className="space-y-1.5 rounded-[18px] bg-surface p-4 ring-1 ring-line">
        {incident.timeline.slice(-7).map((e) => (
          <li key={e.id} className="text-[14px]">
            <span className="mr-2 font-semibold text-ink-3 tabular">
              +{formatClock(e.timestamp - incident.triggeredAt)}
            </span>
            {e.label}
          </li>
        ))}
      </ol>
    </Sheet>
  );
}
