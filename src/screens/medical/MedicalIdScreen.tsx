import { useEffect, useMemo, useState } from 'react';
import { encode } from 'uqr';
import { Lock, Pencil, ScanLine } from '@/ui/icons';
import { useEmergency } from '@/app/useEmergency';
import { SaathiMark } from '@/brand/SaathiLogo';
import { usePrefs } from '@/lib/prefs';
import { ScreenHeader } from '@/ui/ScreenHeader';
import { showToast } from '@/ui/toastStore';
import { formatPhoneForDisplay } from '@/lib/validation';
import { DEMO_PASSPORT } from '@/lib/demoPersona';
import type { EmergencyPassport } from '@/types/emergency';
import { Button, Card, SectionLabel, Sheet, ToggleRow } from '@/ui/primitives';

function QrCode({
  text,
  size = 116,
}: {
  readonly text: string;
  readonly size?: number;
}) {
  const { data } = useMemo(() => encode(text, { ecc: 'M', border: 0 }), [text]);
  const n = data.length;
  const cell = size / n;
  const rects: React.JSX.Element[] = [];
  data.forEach((row, y) => {
    row.forEach((on, x) => {
      if (on)
        rects.push(
          <rect
            key={`${String(x)}-${String(y)}`}
            x={x * cell}
            y={y * cell}
            width={cell + 0.2}
            height={cell + 0.2}
          />
        );
    });
  });
  return (
    <svg
      width={size}
      height={size}
      viewBox={`0 0 ${String(size)} ${String(size)}`}
      role="img"
      aria-label="Medical ID QR code"
      className="fill-ink"
    >
      {rects}
    </svg>
  );
}

export function MedicalIdScreen() {
  const { passport, savePassport } = useEmergency();
  const prefs = usePrefs();
  const [editing, setEditing] = useState(false);

  // Demo persona: seed once (local mode keeps the passport in memory only).
  useEffect(() => {
    if (!passport)
      void savePassport({
        ...DEMO_PASSPORT,
        fullName: `${prefs.userName} Rao`,
        updatedAt: Date.now(),
      });
  }, [passport, savePassport, prefs.userName]);

  const p = passport ?? DEMO_PASSPORT;
  const qrText = `SAATHI MEDICAL ID\n${p.fullName}\nBlood: ${p.bloodGroup}\nAllergies: ${p.allergies || 'None'}\n${p.medicalInfo}\nICE: ${p.emergencyContactName} ${p.emergencyContactPhone}`;

  return (
    <div className="flex h-full flex-col bg-paper">
      <ScreenHeader
        title="Medical ID"
        back={false}
        subtitle="What responders see when it matters"
        right={
          <button
            type="button"
            onClick={() => {
              setEditing(true);
            }}
            className="mr-2 flex h-10 items-center gap-1.5 rounded-full bg-yellow px-3.5 text-[14px] font-bold text-ink"
          >
            <Pencil className="size-4" weight="bold" /> Edit
          </button>
        }
      />
      <div className="flex-1 overflow-y-auto px-4 pt-4 pb-[calc(var(--sab)+96px)] no-scrollbar">
        {/* The card */}
        <div
          className="relative mt-5 overflow-hidden rounded-[28px] bg-surface p-5 shadow-[0_24px_50px_-20px_rgb(14_17_22/.35)] ring-1 ring-line"
          style={{ animation: 'var(--animate-rise)' }}
        >
          <div
            aria-hidden="true"
            className="absolute inset-x-0 top-0 h-1.5 bg-sos"
          />
          <div
            aria-hidden="true"
            className="absolute -right-16 -bottom-16 size-56 rounded-full bg-sos-soft"
          />
          <div className="relative flex items-center justify-between">
            <span className="flex items-center gap-1.5 text-[12px] font-bold tracking-[0.1em] text-sos uppercase">
              <SaathiMark size={16} className="text-sos" /> Emergency medical ID
            </span>
            <span className="text-[12px] text-ink-3">Shown on lock screen</span>
          </div>
          <div className="relative mt-4 flex gap-4">
            <div className="min-w-0 flex-1">
              <p className="font-display text-[26px] leading-tight font-bold">
                {p.fullName}
              </p>
              <p className="text-[14px] text-ink-3">
                67 yrs · speaks ಕನ್ನಡ, English
              </p>
              <div className="mt-4 flex items-center gap-3">
                <div className="grid size-[64px] place-items-center rounded-[18px] bg-sos text-white">
                  <span className="font-display text-[26px] leading-none font-extrabold">
                    {p.bloodGroup}
                  </span>
                </div>
                <div>
                  <p className="text-[12px] font-bold tracking-[0.06em] text-ink-3 uppercase">
                    Blood group
                  </p>
                  <p className="text-[14px] font-semibold text-sos">
                    Allergic: {p.allergies || 'none known'}
                  </p>
                </div>
              </div>
            </div>
            <div className="rounded-[16px] bg-white p-2 ring-1 ring-line">
              <QrCode text={qrText} />
            </div>
          </div>
          <dl className="relative mt-5 space-y-3 border-t border-line pt-4">
            <div>
              <dt className="text-[12px] font-bold tracking-[0.06em] text-ink-3 uppercase">
                Conditions & medication
              </dt>
              <dd className="mt-0.5 text-[15.5px] leading-snug">
                {p.medicalInfo}
              </dd>
            </div>
            <div>
              <dt className="text-[12px] font-bold tracking-[0.06em] text-ink-3 uppercase">
                Emergency contact
              </dt>
              <dd className="mt-0.5 text-[15.5px]">
                {p.emergencyContactName} ·{' '}
                <a
                  className="font-semibold text-help"
                  href={`tel:${p.emergencyContactPhone}`}
                >
                  {formatPhoneForDisplay(p.emergencyContactPhone)}
                </a>
              </dd>
            </div>
          </dl>
        </div>

        <p className="mt-3 flex items-center gap-2 px-1 text-[13px] text-ink-3">
          <ScanLine className="size-4" /> Paramedics scan the QR — no unlock, no
          app needed.
        </p>

        <SectionLabel className="mt-7">Privacy</SectionLabel>
        <Card className="px-4">
          <ToggleRow
            label="Share with responders during SOS"
            description="Only while an SOS is live. Revoked automatically after."
            checked={p.shareDuringSos}
            onChange={(v) => {
              void savePassport({
                ...p,
                shareDuringSos: v,
                updatedAt: Date.now(),
              });
            }}
          />
        </Card>
        <p className="mt-3 flex items-start gap-2 px-1 text-[13px] leading-snug text-ink-3">
          <Lock className="mt-0.5 size-4 shrink-0" /> Stored on this device
          only. Never used for ads or sold.
        </p>

        <EditSheet
          key={`${String(editing)}-${String(p.updatedAt)}`}
          open={editing}
          onClose={() => {
            setEditing(false);
          }}
          passport={p}
          onSave={(next) => {
            void savePassport(next);
            showToast('Medical ID saved');
          }}
        />
      </div>
    </div>
  );
}

function EditSheet({
  open,
  onClose,
  passport,
  onSave,
}: {
  readonly open: boolean;
  readonly onClose: () => void;
  readonly passport: EmergencyPassport;
  readonly onSave: (p: EmergencyPassport) => void;
}) {
  const [draft, setDraft] = useState(passport);
  const field = (
    key:
      | 'fullName'
      | 'bloodGroup'
      | 'allergies'
      | 'medicalInfo'
      | 'emergencyContactName'
      | 'emergencyContactPhone',
    label: string
  ) => (
    <label className="block">
      <span className="mb-1.5 block text-[14.5px] font-semibold">{label}</span>
      <input
        value={draft[key]}
        onChange={(e) => {
          setDraft({ ...draft, [key]: e.target.value });
        }}
        className="h-13 w-full rounded-[16px] bg-surface px-4 py-3 text-[16.5px] ring-1 ring-line outline-none focus:ring-2 focus:ring-help"
      />
    </label>
  );
  return (
    <Sheet open={open} onClose={onClose} title="Edit Medical ID">
      <div className="space-y-3.5">
        {field('fullName', 'Full name')}
        {field('bloodGroup', 'Blood group')}
        {field('allergies', 'Allergies')}
        {field('medicalInfo', 'Conditions & medication')}
        {field('emergencyContactName', 'Emergency contact')}
        {field('emergencyContactPhone', 'Contact phone')}
        <Button
          className="w-full"
          onClick={() => {
            onSave({ ...draft, updatedAt: Date.now() });
            onClose();
          }}
        >
          Save
        </Button>
      </div>
    </Sheet>
  );
}
