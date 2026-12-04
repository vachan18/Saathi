import { AnimatePresence, m } from 'motion/react';
import { useState } from 'react';
import {
  CarProfile,
  Drop,
  Phone,
  UsersThree,
  X,
  type IconType,
} from '@/ui/icons';
import { speakText } from '@/features/safety/speakLocation';
import { haptic } from '@/ui/motion';
import { Pressable } from '@/ui/primitives';

interface Role {
  readonly id: string;
  readonly Icon: IconType;
  readonly en: string;
  readonly kn: string;
  readonly hi: string;
  readonly tint: string;
}

const ROLES: readonly Role[] = [
  {
    id: 'call',
    Icon: Phone,
    en: 'YOU — call 108 now',
    kn: 'ನೀವು — ಈಗಲೇ 108 ಗೆ ಕರೆ ಮಾಡಿ',
    hi: 'आप — अभी 108 पर कॉल करें',
    tint: 'bg-ink text-yellow',
  },
  {
    id: 'traffic',
    Icon: CarProfile,
    en: 'YOU — stop the traffic',
    kn: 'ನೀವು — ವಾಹನಗಳನ್ನು ನಿಲ್ಲಿಸಿ',
    hi: 'आप — ट्रैफ़िक रोकें',
    tint: 'bg-ink text-yellow',
  },
  {
    id: 'cloth',
    Icon: Drop,
    en: 'YOU — bring a clean cloth & water',
    kn: 'ನೀವು — ಶುದ್ಧ ಬಟ್ಟೆ, ನೀರು ತನ್ನಿ',
    hi: 'आप — साफ़ कपड़ा और पानी लाएँ',
    tint: 'bg-ink text-yellow',
  },
];

/**
 * Crowd role cards. Bystander apathy is mostly diffusion of responsibility:
 * everyone assumes someone else will act. Pointing at one person with one job
 * breaks it. Shown full-screen, huge, in three languages, and spoken aloud.
 */
export function CrowdRoles() {
  const [open, setOpen] = useState<Role | null>(null);
  return (
    <section aria-label="Get others to help" className="mt-5">
      <p className="mb-2 flex items-center gap-2 text-[14px] font-bold text-ink">
        <UsersThree className="size-5" weight="fill" /> Crowd around? Give each
        person one job
      </p>
      <div className="grid gap-2">
        {ROLES.map((r) => (
          <Pressable
            key={r.id}
            onClick={() => {
              haptic(15);
              setOpen(r);
              speakText(r.en.replace('YOU —', 'You,'));
            }}
            className="flex items-center gap-3 rounded-[14px] bg-surface p-3 text-left ring-1 ring-line"
          >
            <span
              className={`grid size-11 place-items-center rounded-[12px] ${r.tint}`}
            >
              <r.Icon className="size-6" weight="fill" />
            </span>
            <span className="flex-1 text-[15.5px] font-bold">{r.en}</span>
            <span className="rounded-full bg-ink px-2.5 py-1 text-[12px] font-bold text-yellow">
              Show
            </span>
          </Pressable>
        ))}
      </div>
      <AnimatePresence>
        {open && (
          <m.div
            className="fixed inset-0 z-[90] flex flex-col bg-ink px-6 pt-[calc(var(--sat)+16px)] pb-[calc(var(--sab)+24px)] text-white"
            initial={{ opacity: 0, scale: 1.04 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0 }}
            role="dialog"
            aria-label={open.en}
          >
            <Pressable
              onClick={() => {
                setOpen(null);
              }}
              aria-label="Close"
              className="ml-auto grid size-12 place-items-center rounded-full bg-white/10"
            >
              <X className="size-6" weight="bold" />
            </Pressable>
            <div className="flex flex-1 flex-col justify-center">
              <m.span
                initial={{ scale: 0.5 }}
                animate={{ scale: 1 }}
                transition={{ type: 'spring', stiffness: 300, damping: 16 }}
              >
                <open.Icon className="size-20 text-yellow" weight="fill" />
              </m.span>
              <p className="font-display mt-6 text-[46px] leading-[1.05] font-extrabold text-yellow">
                {open.en}
              </p>
              <p className="mt-5 text-[28px] leading-snug font-bold">
                {open.kn}
              </p>
              <p className="mt-3 text-[26px] leading-snug font-bold text-night-text-2">
                {open.hi}
              </p>
            </div>
            <p className="text-center text-[15px] text-night-text-2">
              Point the screen at one person.
            </p>
          </m.div>
        )}
      </AnimatePresence>
    </section>
  );
}
