import { useState } from 'react';
import {
  BadgeCheck,
  HeartHandshake,
  MessageSquareText,
  Plus,
  Trash2,
} from '@/ui/icons';
import { useEmergency } from '@/app/useEmergency';
import { useRescueRuntime } from '@/features/rescue/rescueRuntimeContext';
import { buildSosSms } from '@/features/rescue/sms';
import { usePrefs } from '@/lib/prefs';
import { ScreenHeader } from '@/ui/ScreenHeader';
import { showToast } from '@/ui/toastStore';
import { formatPhoneForDisplay } from '@/lib/validation';
import {
  Avatar,
  Button,
  Pressable,
  SectionLabel,
  Sheet,
} from '@/ui/primitives';
import { cn } from '@/utils/cn';

const RELATIONS = [
  'Son',
  'Daughter',
  'Spouse',
  'Parent',
  'Friend',
  'Neighbour',
] as const;

export function CircleScreen() {
  const {
    contacts,
    removeTrustedContact,
    toggleContactVerified,
    addTrustedContact: restoreContact,
  } = useEmergency();
  const { origin, address, battery } = useRescueRuntime();
  const prefs = usePrefs();
  const [adding, setAdding] = useState(false);
  const preview = buildSosSms({
    name: prefs.userName,
    emergencyType: 'medical',
    bystander: false,
    location: origin,
    accuracyMeters: 8,
    address: address?.short ?? null,
    battery,
    at: new Date(),
  });

  return (
    <div className="flex h-full flex-col bg-paper">
      <ScreenHeader
        title="My circle"
        subtitle="Alerted first, in this order, with your live location"
        back={false}
      />
      <div className="flex-1 overflow-y-auto px-4 pt-1 pb-[calc(var(--sab)+96px)] no-scrollbar">
        <ol className="mt-5 space-y-2.5">
          {contacts.map((c, i) => (
            <li
              key={c.id}
              className="flex items-center gap-3 rounded-[22px] bg-surface p-3.5 shadow-card ring-1 ring-line"
            >
              <span className="font-display w-4 text-center text-[15px] font-bold text-ink-3">
                {i + 1}
              </span>
              <Avatar name={c.name} size={46} />
              <div className="min-w-0 flex-1">
                <p className="flex items-center gap-1.5 truncate text-[16.5px] font-semibold">
                  {c.name}
                  {c.status === 'verified' && (
                    <BadgeCheck
                      className="size-[18px] shrink-0 text-help"
                      aria-label="Verified"
                    />
                  )}
                </p>
                <p className="text-[13.5px] text-ink-3">
                  {c.relationship} ·{' '}
                  <span className="whitespace-nowrap">
                    {formatPhoneForDisplay(c.phone)}
                  </span>
                </p>
              </div>
              <Pressable
                onClick={() => {
                  toggleContactVerified(c.id);
                }}
                className={cn(
                  'h-8 rounded-full px-3 text-[12.5px] font-semibold',
                  c.status === 'verified'
                    ? 'bg-safe-soft text-safe'
                    : 'bg-warn-soft text-ink'
                )}
              >
                {c.status === 'verified' ? 'Joined' : 'Invited'}
              </Pressable>
              <Pressable
                onClick={() => {
                  removeTrustedContact(c.id);
                  showToast(
                    `${c.name.split(' ')[0] ?? c.name} removed from your circle`,
                    {
                      action: {
                        label: 'Undo',
                        run: () => {
                          restoreContact({
                            name: c.name,
                            phone: c.phone,
                            relationship: c.relationship,
                          });
                        },
                      },
                    }
                  );
                }}
                aria-label={`Remove ${c.name}`}
                className="grid size-9 place-items-center rounded-full text-ink-3"
              >
                <Trash2 className="size-[18px]" />
              </Pressable>
            </li>
          ))}
        </ol>

        {contacts.length < 5 && (
          <Pressable
            onClick={() => {
              setAdding(true);
            }}
            className="mt-2.5 flex h-[64px] w-full items-center gap-3 rounded-[22px] border-2 border-dashed border-line px-4 text-[16px] font-semibold text-ink-2"
          >
            <span className="grid size-10 place-items-center rounded-full bg-sunken">
              <Plus className="size-5" />
            </span>
            Add someone you trust
          </Pressable>
        )}

        <SectionLabel className="mt-8">What they receive</SectionLabel>
        <div className="rounded-[22px] bg-surface p-4 shadow-card ring-1 ring-line">
          <div className="flex items-center gap-2 text-[13px] font-semibold text-ink-3">
            <MessageSquareText className="size-4" /> App alert + SMS backup
            (works on 2G)
          </div>
          <p className="mt-3 rounded-[16px] rounded-tl-[6px] bg-sunken p-3.5 text-[14.5px] leading-relaxed">
            {preview}
          </p>
          <p className="mt-2 text-[12.5px] text-ink-3">
            {preview.length} characters · fits{' '}
            {preview.length <= 160
              ? 'one SMS'
              : `${String(Math.ceil(preview.length / 153))} SMS parts`}
          </p>
        </div>

        <SectionLabel className="mt-8">Community responders</SectionLabel>
        <div className="flex items-center gap-3 rounded-[22px] bg-ink p-4 text-white">
          <span className="grid size-12 shrink-0 place-items-center rounded-[15px] bg-yellow text-ink">
            <HeartHandshake className="size-6" />
          </span>
          <div>
            <p className="font-display text-[17px] font-bold">
              Saathi volunteers near you
            </p>
            <p className="mt-0.5 text-[13.5px] leading-snug text-white/65">
              CPR-trained neighbours who opt in to respond within 500 m. Pilot
              concept for Koramangala.
            </p>
          </div>
        </div>

        <AddContactSheet
          open={adding}
          onClose={() => {
            setAdding(false);
          }}
        />
      </div>
    </div>
  );
}

function AddContactSheet({
  open,
  onClose,
}: {
  readonly open: boolean;
  readonly onClose: () => void;
}) {
  const { addTrustedContact } = useEmergency();
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [relationship, setRelationship] = useState<string>('Son');
  const [errors, setErrors] = useState<{ name?: string; phone?: string }>({});

  return (
    <Sheet open={open} onClose={onClose} title="Add to your circle">
      <form
        onSubmit={(e) => {
          e.preventDefault();
          const res = addTrustedContact({ name, phone, relationship });
          if (!res.valid) {
            setErrors(res.errors);
            return;
          }
          setName('');
          setPhone('');
          setErrors({});
          showToast(
            `${name.split(' ')[0] ?? name} added — they’ll be alerted in an SOS`
          );
          onClose();
        }}
        className="space-y-4"
      >
        <label className="block">
          <span className="mb-1.5 block text-[15px] font-semibold">Name</span>
          <input
            value={name}
            onChange={(e) => {
              setName(e.target.value);
            }}
            autoComplete="name"
            className="h-14 w-full rounded-[16px] bg-surface px-4 text-[17px] ring-1 ring-line outline-none focus:ring-2 focus:ring-help"
          />
          {errors.name && (
            <span className="mt-1 block text-[13px] text-sos">
              {errors.name}
            </span>
          )}
        </label>
        <label className="block">
          <span className="mb-1.5 block text-[15px] font-semibold">
            Mobile number
          </span>
          <input
            value={phone}
            onChange={(e) => {
              setPhone(e.target.value);
            }}
            inputMode="tel"
            autoComplete="tel"
            placeholder="+91 98450 00000"
            className="h-14 w-full rounded-[16px] bg-surface px-4 text-[17px] ring-1 ring-line outline-none focus:ring-2 focus:ring-help"
          />
          {errors.phone && (
            <span className="mt-1 block text-[13px] text-sos">
              {errors.phone}
            </span>
          )}
        </label>
        <div>
          <span className="mb-1.5 block text-[15px] font-semibold">
            Relationship
          </span>
          <div className="flex flex-wrap gap-2">
            {RELATIONS.map((r) => (
              <Pressable
                key={r}
                onClick={() => {
                  setRelationship(r);
                }}
                aria-pressed={relationship === r}
                className={cn(
                  'h-10 rounded-full px-4 text-[14.5px] font-semibold ring-1',
                  relationship === r
                    ? 'bg-ink text-white ring-ink'
                    : 'bg-surface ring-line'
                )}
              >
                {r}
              </Pressable>
            ))}
          </div>
        </div>
        <Button type="submit" className="w-full">
          Add to circle
        </Button>
      </form>
    </Sheet>
  );
}
