import { AnimatePresence, m } from 'motion/react';
import { useEffect, useState } from 'react';
import { encode } from 'uqr';
import {
  Ambulance,
  Camera,
  Flashlight,
  IdentificationCard,
  LockSimple,
  MapPin,
  ShieldCheck,
  User,
  X,
} from '@/ui/icons';
import { SaathiMark } from '@/brand/SaathiLogo';
import { formatClock } from '@/features/rescue/display';
import {
  openLiveChannel,
  type LiveSnapshot,
} from '@/features/rescue/liveShare';
import { useNow } from '@/hooks/useDeviceStatus';
import { DEMO_PASSPORT } from '@/lib/demoPersona';
import { formatEta } from '@/lib/geo/geoMath';
import { usePrefs } from '@/lib/prefs';
import { formatPhoneForDisplay } from '@/lib/validation';
import { useDarkStatusBar } from '@/shell/statusTone';
import { RollingText } from '@/ui/RollingText';
import { Pressable } from '@/ui/primitives';

/**
 * The person's phone while locked (in a pocket, on the road):
 * - a Live Activity showing the ambulance closing in, and
 * - an Emergency Medical ID paramedics can open without unlocking.
 */
export function LockScreen() {
  useDarkStatusBar(true);
  const now = useNow(1000);
  const [snap, setSnap] = useState<LiveSnapshot | null>(null);
  const [medOpen, setMedOpen] = useState(false);

  useEffect(() => {
    const ch = openLiveChannel((msg) => {
      if (msg.type === 'victim_state') setSnap(msg.snapshot);
      if (msg.type === 'victim_idle') setSnap(null);
    });
    ch.post({ type: 'request_state' });
    return () => {
      ch.close();
    };
  }, []);

  const d = new Date(now);
  const active = snap?.status === 'active' ? snap : null;
  const amb = active?.responders.find((r) => r.kind === 'ambulance');
  const fam = active?.responders.find((r) => r.kind === 'family');
  const ambMoving =
    amb && (amb.status === 'accepted' || amb.status === 'en_route');

  return (
    <div
      className="relative flex h-full flex-col overflow-hidden text-white"
      style={{
        background:
          'linear-gradient(170deg, #1c1f3a 0%, #2b1838 45%, #3a1a22 100%)',
      }}
    >
      <span
        aria-hidden="true"
        className="absolute top-[18%] left-[-20%] size-[340px] rounded-full opacity-20 blur-[90px]"
        style={{ background: '#fcc32c', animation: 'var(--animate-aurora-a)' }}
      />
      <span
        aria-hidden="true"
        className="absolute right-[-25%] bottom-[10%] size-[360px] rounded-full opacity-10 blur-[90px]"
        style={{ background: '#fcc32c', animation: 'var(--animate-aurora-b)' }}
      />

      <div className="relative mt-[calc(var(--sat)+18px)] flex flex-col items-center">
        <LockSimple className="size-5 text-white/80" weight="fill" />
        <p className="mt-2 text-[17px] font-semibold text-white/85">
          {d.toLocaleDateString('en-IN', {
            weekday: 'long',
            day: 'numeric',
            month: 'long',
          })}
        </p>
        <p className="font-display text-[88px] leading-none font-semibold tracking-[-0.03em] tabular">
          {d.toLocaleTimeString('en-IN', {
            hour: 'numeric',
            minute: '2-digit',
            hour12: false,
          })}
        </p>
      </div>

      <div className="relative mt-6 px-3">
        <AnimatePresence mode="wait">
          {active ? (
            <m.section
              key="live"
              aria-label="Saathi live activity"
              className="rounded-[28px] bg-black/55 p-4 ring-1 ring-white/10 backdrop-blur-xl"
              initial={{ opacity: 0, y: 20, scale: 0.95 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ type: 'spring', stiffness: 300, damping: 26 }}
            >
              <div className="flex items-center gap-2">
                <span className="grid size-7 place-items-center rounded-[9px] bg-sos">
                  <SaathiMark size={18} strokeWidth={7} />
                </span>
                <span className="text-[14px] font-semibold">Saathi</span>
                <span className="ml-auto flex items-center gap-1.5 rounded-full bg-sos/25 px-2.5 py-1 text-[12px] font-bold text-white">
                  <span
                    className="size-1.5 rounded-full bg-sos"
                    style={{ animation: 'var(--animate-pulse-dot)' }}
                  />
                  SOS LIVE ·{' '}
                  <span className="font-mono tabular">
                    {formatClock(now - active.triggeredAt)}
                  </span>
                </span>
              </div>
              <div className="mt-3">
                <p className="text-[14px] text-white/70">
                  {amb?.status === 'arrived'
                    ? 'Ambulance'
                    : 'Ambulance arriving'}
                </p>
                <p className="font-display text-[34px] leading-none font-bold">
                  {amb?.status === 'arrived' ? (
                    'Here'
                  ) : ambMoving ? (
                    <RollingText text={`in ${formatEta(amb.etaSeconds)}`} />
                  ) : (
                    'Dispatching…'
                  )}
                </p>
                <p className="mt-1.5 flex items-center gap-1 text-[13px] text-white/70">
                  <MapPin className="size-4 shrink-0" weight="fill" />
                  <span className="truncate">{active.address}</span>
                </p>
              </div>
              {/* progress track */}
              <div className="relative mt-4 h-9">
                <div className="absolute inset-x-1 top-1/2 h-1.5 -translate-y-1/2 rounded-full bg-white/15" />
                <m.div
                  className="absolute top-1/2 left-1 h-1.5 -translate-y-1/2 rounded-full bg-yellow"
                  animate={{
                    width: `calc(${String((amb?.progress ?? 0) * 100)}% - 8px)`,
                  }}
                  transition={{ duration: 0.4 }}
                />
                <m.span
                  className="absolute top-1/2 grid size-9 -translate-y-1/2 place-items-center rounded-full bg-yellow text-ink shadow-[0_0_0_4px_rgb(252_195_44/.25)]"
                  animate={{
                    left: `calc(${String((amb?.progress ?? 0) * 100)}% - ${String((amb?.progress ?? 0) * 36)}px)`,
                  }}
                  transition={{ duration: 0.4 }}
                >
                  <Ambulance className="size-5" weight="fill" />
                </m.span>
                <span className="absolute top-1/2 right-0 grid size-9 -translate-y-1/2 place-items-center rounded-full bg-sos">
                  <User className="size-5" weight="fill" />
                </span>
              </div>
              {fam && (
                <p className="mt-3 flex items-center gap-2 text-[14px] text-white/80">
                  <span className="grid size-6 place-items-center rounded-full bg-yellow text-ink">
                    <User className="size-3.5" weight="fill" />
                  </span>
                  {fam.status === 'en_route' || fam.status === 'accepted'
                    ? `${fam.name.split(' ')[0] ?? ''} is on the way · ${formatEta(fam.etaSeconds)}`
                    : `${fam.name.split(' ')[0] ?? ''} has been alerted`}
                </p>
              )}
            </m.section>
          ) : (
            <m.section
              key="idle"
              className="mx-auto flex w-fit items-center gap-2.5 rounded-full bg-black/35 py-2 pr-4 pl-2 ring-1 ring-white/10 backdrop-blur-xl"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
            >
              <span className="grid size-8 place-items-center rounded-full bg-safe">
                <ShieldCheck className="size-[18px]" weight="fill" />
              </span>
              <span className="text-[14px] font-semibold">
                Saathi is ready · crash detection on
              </span>
            </m.section>
          )}
        </AnimatePresence>
      </div>

      <div className="flex-1" />

      <div className="relative mb-[calc(var(--sab)+26px)] flex items-end justify-between px-10">
        <span className="grid size-[50px] place-items-center rounded-full bg-white/15 backdrop-blur-xl">
          <Flashlight className="size-6" weight="fill" />
        </span>
        <Pressable
          onClick={() => {
            setMedOpen(true);
          }}
          className="flex h-12 items-center gap-2 rounded-full bg-sos px-5 text-[15px] font-bold shadow-[0_10px_30px_-8px_rgb(239_59_45/.8)]"
        >
          <IdentificationCard className="size-5" weight="fill" /> Medical ID
        </Pressable>
        <span className="grid size-[50px] place-items-center rounded-full bg-white/15 backdrop-blur-xl">
          <Camera className="size-6" weight="fill" />
        </span>
      </div>

      <AnimatePresence>
        {medOpen && (
          <LockMedicalId
            onClose={() => {
              setMedOpen(false);
            }}
          />
        )}
      </AnimatePresence>
    </div>
  );
}

function LockMedicalId({ onClose }: { readonly onClose: () => void }) {
  const prefs = usePrefs();
  const p = { ...DEMO_PASSPORT, fullName: `${prefs.userName} Rao` };
  const qr = encode(
    `SAATHI MEDICAL ID\n${p.fullName}\nBlood: ${p.bloodGroup}\nAllergies: ${p.allergies}\n${p.medicalInfo}\nICE: ${p.emergencyContactName} ${p.emergencyContactPhone}`,
    { ecc: 'M', border: 0 }
  ).data;
  const cell = 104 / qr.length;
  return (
    <m.div
      className="absolute inset-0 z-20 flex flex-col bg-black/40 backdrop-blur-md"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      role="dialog"
      aria-label="Emergency Medical ID"
    >
      <m.div
        className="mt-auto rounded-t-[32px] bg-paper p-5 pb-[calc(var(--sab)+20px)] text-ink"
        initial={{ y: '100%' }}
        animate={{ y: 0 }}
        exit={{ y: '100%' }}
        transition={{ type: 'spring', stiffness: 300, damping: 32 }}
      >
        <div className="flex items-center justify-between">
          <p className="flex items-center gap-1.5 text-[13px] font-bold tracking-[0.08em] text-sos uppercase">
            <SaathiMark size={16} className="text-sos" /> Emergency Medical ID
          </p>
          <Pressable
            onClick={onClose}
            aria-label="Close"
            className="grid size-9 place-items-center rounded-full bg-sunken"
          >
            <X className="size-[18px]" weight="bold" />
          </Pressable>
        </div>
        <p className="mt-1 text-[13px] text-ink-3">
          Visible without unlocking — for paramedics and helpers.
        </p>
        <div className="mt-4 flex gap-4">
          <div className="min-w-0 flex-1">
            <p className="font-display text-[26px] leading-tight font-bold">
              {p.fullName}
            </p>
            <p className="text-[14px] text-ink-3">67 yrs · ಕನ್ನಡ, English</p>
            <div className="mt-3 flex items-center gap-3">
              <span className="font-display grid size-[58px] place-items-center rounded-[16px] bg-sos text-[24px] font-extrabold text-white">
                {p.bloodGroup}
              </span>
              <span className="text-[14px] font-semibold text-sos-deep">
                Allergic: {p.allergies}
              </span>
            </div>
          </div>
          <svg
            width="104"
            height="104"
            viewBox="0 0 104 104"
            role="img"
            aria-label="Medical ID QR code"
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
        </div>
        <p className="mt-4 rounded-[16px] bg-surface p-3.5 text-[15px] leading-snug ring-1 ring-line">
          {p.medicalInfo}
        </p>
        <a
          href={`tel:${p.emergencyContactPhone}`}
          className="mt-3 flex h-14 items-center justify-center gap-2 rounded-[18px] bg-ink text-[16px] font-semibold text-white"
        >
          Call {p.emergencyContactName} ·{' '}
          {formatPhoneForDisplay(p.emergencyContactPhone)}
        </a>
      </m.div>
    </m.div>
  );
}
