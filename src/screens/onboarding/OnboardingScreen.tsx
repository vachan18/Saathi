import { AnimatePresence, m } from 'motion/react';
import { useState, type ReactNode } from 'react';
import { Bell, Check, LocateFixed, Mic, Users } from '@/ui/icons';
import { useNavigate } from 'react-router-dom';
import { useEmergency } from '@/app/useEmergency';
import { SaathiWordmark } from '@/brand/SaathiLogo';
import { DEMO_CONTACTS } from '@/lib/demoPersona';
import { SUPPORTED_LANGUAGES } from '@/lib/i18n';
import { Avatar, Button, Pressable } from '@/ui/primitives';
import { IntroCarousel } from '@/screens/onboarding/IntroCarousel';
import { haptic } from '@/ui/motion';
import { cn } from '@/utils/cn';

type Perm = 'idle' | 'granted' | 'denied';

export function OnboardingScreen() {
  const navigate = useNavigate();
  const {
    onboarding,
    setLanguage,
    refreshLocation,
    contacts,
    addTrustedContact,
    completeOnboarding,
    triggerSos,
    markPermissionsExplained,
  } = useEmergency();
  const [step, setStep] = useState(0);
  const [perms, setPerms] = useState<
    Record<'location' | 'mic' | 'notify', Perm>
  >({ location: 'idle', mic: 'idle', notify: 'idle' });
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [error, setError] = useState<string | null>(null);

  const next = () => {
    haptic(8);
    setStep((s) => s + 1);
  };

  const ask = async (key: 'location' | 'mic' | 'notify') => {
    try {
      if (key === 'location') {
        await refreshLocation();
        setPerms((p) => ({ ...p, location: 'granted' }));
      } else if (key === 'mic') {
        const stream = await navigator.mediaDevices.getUserMedia({
          audio: true,
        });
        stream.getTracks().forEach((t) => {
          t.stop();
        });
        setPerms((p) => ({ ...p, mic: 'granted' }));
      } else {
        const res =
          'Notification' in window
            ? await Notification.requestPermission()
            : 'denied';
        setPerms((p) => ({
          ...p,
          notify: res === 'granted' ? 'granted' : 'denied',
        }));
      }
    } catch {
      setPerms((p) => ({ ...p, [key]: 'denied' }));
    }
  };

  const emergencyNow = () => {
    haptic(40);
    triggerSos({ immediate: true, bystanderMode: false });
    void navigate('/sos');
  };

  return (
    <div className="relative flex h-full flex-col overflow-hidden bg-paper">
      {/* Always-available emergency exit */}
      <div className="absolute top-[calc(var(--sat)+6px)] right-4 z-20">
        <Pressable
          onClick={emergencyNow}
          className="flex h-10 items-center gap-2 rounded-full bg-sos px-4 text-[14px] font-bold text-white shadow-[0_8px_20px_-8px_rgb(239_59_45/.8)]"
        >
          <span className="size-2 rounded-full bg-white" /> Emergency? SOS now
        </Pressable>
      </div>

      {step === 0 && (
        <div className="absolute top-[calc(var(--sat)+10px)] left-6 z-20">
          <SaathiWordmark markSize={26} className="text-[17px]" />
        </div>
      )}
      {step > 0 && (
        <div
          className="absolute top-[calc(var(--sat)+20px)] left-5 z-20 flex gap-1.5"
          aria-label={`Step ${String(step)} of 3`}
        >
          {[1, 2, 3].map((i) => (
            <span
              key={i}
              className={cn(
                'h-1.5 rounded-full transition-all duration-500',
                i <= step ? 'w-6 bg-ink' : 'w-3 bg-ink/15'
              )}
            />
          ))}
        </div>
      )}

      <AnimatePresence mode="wait">
        <m.div
          key={step}
          className="flex flex-1 flex-col px-6 pt-[calc(var(--sat)+64px)] pb-[calc(var(--sab)+20px)]"
          initial={{ opacity: 0, x: 30 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: -30 }}
          transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
        >
          {step === 0 && (
            <>
              <IntroCarousel />
              <p className="mb-2.5 text-[14px] font-semibold text-ink-3">
                Choose your language
              </p>
              <div className="grid grid-cols-3 gap-2">
                {SUPPORTED_LANGUAGES.map((l) => (
                  <Pressable
                    key={l.code}
                    onClick={() => {
                      setLanguage(l.code);
                    }}
                    aria-pressed={onboarding.language === l.code}
                    className={cn(
                      'h-[52px] rounded-[16px] text-[17px] font-semibold ring-1 transition-colors',
                      onboarding.language === l.code
                        ? 'bg-ink text-yellow ring-ink'
                        : 'bg-surface ring-line'
                    )}
                  >
                    {l.nativeName}
                  </Pressable>
                ))}
              </div>
              <Button className="mt-5 w-full" size="xl" onClick={next}>
                Get started
              </Button>
            </>
          )}

          {step === 1 && (
            <>
              <h1 className="font-display text-[32px] leading-tight font-bold">
                Three things that make help faster
              </h1>
              <p className="mt-2 text-[16px] text-ink-2">
                Used only during an emergency. You stay in control.
              </p>
              <div className="mt-7 space-y-3">
                <PermRow
                  icon={<LocateFixed className="size-5" />}
                  title="Location"
                  body="So help finds you, to the metre."
                  state={perms.location}
                  onAllow={() => {
                    void ask('location');
                  }}
                />
                <PermRow
                  icon={<Mic className="size-5" />}
                  title="Microphone"
                  body="Say “Help” when you can’t tap."
                  state={perms.mic}
                  onAllow={() => {
                    void ask('mic');
                  }}
                />
                <PermRow
                  icon={<Bell className="size-5" />}
                  title="Alerts"
                  body="Know when someone you love needs you."
                  state={perms.notify}
                  onAllow={() => {
                    void ask('notify');
                  }}
                />
              </div>
              <div className="flex-1" />
              <Button
                className="w-full"
                size="xl"
                onClick={() => {
                  markPermissionsExplained();
                  next();
                }}
              >
                Continue
              </Button>
            </>
          )}

          {step === 2 && (
            <>
              <h1 className="font-display text-[32px] leading-tight font-bold">
                Who should we alert first?
              </h1>
              <p className="mt-2 text-[16px] text-ink-2">
                They’ll get your live location and can see help arriving.
              </p>
              <div className="mt-6 space-y-2.5">
                {contacts.map((c) => (
                  <m.div
                    key={c.id}
                    layout
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="flex items-center gap-3 rounded-[20px] bg-surface p-3 shadow-card ring-1 ring-line"
                  >
                    <Avatar name={c.name} size={42} />
                    <div className="min-w-0 flex-1">
                      <p className="text-[16px] font-semibold">{c.name}</p>
                      <p className="text-[13px] text-ink-3">{c.relationship}</p>
                    </div>
                    <Check className="size-5 text-safe" />
                  </m.div>
                ))}
              </div>
              {contacts.length < 5 && (
                <form
                  className="mt-3 grid grid-cols-[1fr_1fr_auto] gap-2"
                  onSubmit={(e) => {
                    e.preventDefault();
                    const res = addTrustedContact({
                      name,
                      phone,
                      relationship: 'Family',
                    });
                    if (!res.valid) {
                      setError(res.errors.name ?? res.errors.phone ?? null);
                      return;
                    }
                    setName('');
                    setPhone('');
                    setError(null);
                  }}
                >
                  <input
                    aria-label="Name"
                    placeholder="Name"
                    value={name}
                    onChange={(e) => {
                      setName(e.target.value);
                    }}
                    className="h-13 min-w-0 rounded-[16px] bg-surface px-3.5 py-3 text-[16px] ring-1 ring-line outline-none focus:ring-2 focus:ring-help"
                  />
                  <input
                    aria-label="Phone"
                    placeholder="Phone"
                    inputMode="tel"
                    value={phone}
                    onChange={(e) => {
                      setPhone(e.target.value);
                    }}
                    className="h-13 min-w-0 rounded-[16px] bg-surface px-3.5 py-3 text-[16px] ring-1 ring-line outline-none focus:ring-2 focus:ring-help"
                  />
                  <Button
                    type="submit"
                    size="md"
                    className="h-auto"
                    aria-label="Add contact"
                  >
                    Add
                  </Button>
                </form>
              )}
              {error && <p className="mt-2 text-[13.5px] text-sos">{error}</p>}
              {contacts.length === 0 && (
                <Pressable
                  onClick={() => {
                    DEMO_CONTACTS.forEach((c) => addTrustedContact(c));
                  }}
                  className="mt-3 flex h-12 items-center justify-center gap-2 rounded-[16px] bg-help-soft text-[15px] font-semibold text-help"
                >
                  <Users className="size-4" /> Use demo family (Arjun & Meera)
                </Pressable>
              )}
              <div className="flex-1" />
              <Button
                className="w-full"
                size="xl"
                onClick={next}
                disabled={contacts.length === 0}
              >
                Continue
              </Button>
            </>
          )}

          {step === 3 && (
            <>
              <div className="flex flex-1 flex-col items-center justify-center text-center">
                <m.div
                  className="grid size-[120px] place-items-center rounded-full bg-safe text-white"
                  initial={{ scale: 0.5 }}
                  animate={{ scale: 1 }}
                  transition={{ type: 'spring', stiffness: 260, damping: 16 }}
                >
                  <Check className="size-14" weight="bold" />
                </m.div>
                <h1 className="font-display mt-8 text-[34px] font-bold">
                  You’re protected.
                </h1>
                <p className="mt-2 max-w-[290px] text-[17px] leading-relaxed text-ink-2">
                  In an emergency, tap <b className="text-sos">SOS</b> once. Or
                  just say “Help”. We’ll do the rest.
                </p>
              </div>
              <SaathiWordmark
                className="mx-auto mb-6 text-[18px]"
                markSize={24}
              />
              <Button
                className="w-full"
                size="xl"
                variant="sos"
                onClick={() => {
                  completeOnboarding();
                  void navigate('/');
                }}
              >
                Open Saathi
              </Button>
            </>
          )}
        </m.div>
      </AnimatePresence>
    </div>
  );
}

function PermRow({
  icon,
  title,
  body,
  state,
  onAllow,
}: {
  readonly icon: ReactNode;
  readonly title: string;
  readonly body: string;
  readonly state: Perm;
  readonly onAllow: () => void;
}) {
  return (
    <div className="flex items-center gap-3.5 rounded-[22px] bg-surface p-4 shadow-card ring-1 ring-line">
      <span className="grid size-11 shrink-0 place-items-center rounded-[14px] bg-sunken text-ink">
        {icon}
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-[16.5px] font-semibold">{title}</p>
        <p className="text-[14px] leading-snug text-ink-3">{body}</p>
      </div>
      {state === 'granted' ? (
        <span className="grid size-10 place-items-center rounded-full bg-safe text-white">
          <Check className="size-5" weight="bold" />
        </span>
      ) : (
        <Pressable
          onClick={onAllow}
          className={cn(
            'h-10 rounded-full px-4 text-[14.5px] font-semibold',
            state === 'denied' ? 'bg-sunken text-ink-3' : 'bg-ink text-white'
          )}
        >
          {state === 'denied' ? 'Later' : 'Allow'}
        </Pressable>
      )}
    </div>
  );
}
