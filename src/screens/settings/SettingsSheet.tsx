import {
  Accessibility,
  Contrast,
  Languages,
  MapPinned,
  Smartphone,
  Sparkles,
  Type,
  Volume2,
  Wifi,
  CarProfile,
} from '@/ui/icons';
import { raiseImpact } from '@/features/impact/impactStore';
import { useEmergency } from '@/app/useEmergency';
import { SUPPORTED_LANGUAGES } from '@/lib/i18n';
import { setPrefs, usePrefs, type AppPrefs } from '@/lib/prefs';
import { Pressable, SectionLabel, Sheet, ToggleRow } from '@/ui/primitives';
import { haptic } from '@/ui/motion';
import { cn } from '@/utils/cn';

function Segmented<T extends string | number>({
  value,
  options,
  onChange,
  label,
}: {
  readonly value: T;
  readonly options: readonly { value: T; label: string }[];
  readonly onChange: (v: T) => void;
  readonly label: string;
}) {
  return (
    <div
      role="radiogroup"
      aria-label={label}
      className="grid auto-cols-fr grid-flow-col gap-1 rounded-[14px] bg-sunken p-1"
    >
      {options.map((o) => (
        <button
          key={String(o.value)}
          type="button"
          role="radio"
          aria-checked={value === o.value}
          onClick={() => {
            haptic(6);
            onChange(o.value);
          }}
          className={cn(
            'h-10 rounded-[11px] text-[14px] font-semibold transition-all',
            value === o.value ? 'bg-surface text-ink shadow-card' : 'text-ink-3'
          )}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

export function SettingsSheet({
  open,
  onClose,
}: {
  readonly open: boolean;
  readonly onClose: () => void;
}) {
  const {
    onboarding,
    setLanguage,
    accessibility,
    setAccessibility,
    clearDeviceData,
  } = useEmergency();
  const prefs = usePrefs();
  const set = (patch: Partial<AppPrefs>) => {
    setPrefs(patch);
  };

  return (
    <Sheet open={open} onClose={onClose} title="Settings">
      <SectionLabel>Language</SectionLabel>
      <div className="mb-6 grid grid-cols-3 gap-2">
        {SUPPORTED_LANGUAGES.map((l) => (
          <Pressable
            key={l.code}
            onClick={() => {
              setLanguage(l.code);
            }}
            className={cn(
              'h-14 rounded-[16px] text-[16px] font-semibold ring-1',
              onboarding.language === l.code
                ? 'bg-ink text-white ring-ink'
                : 'bg-surface ring-line'
            )}
            aria-pressed={onboarding.language === l.code}
          >
            {l.nativeName}
          </Pressable>
        ))}
      </div>

      <SectionLabel>Made for everyone</SectionLabel>
      <div className="mb-6 divide-y divide-line rounded-[20px] bg-surface px-4 ring-1 ring-line">
        <ToggleRow
          icon={<Sparkles className="size-[18px]" />}
          label="Simple mode"
          description="One giant SOS and two call buttons. Ideal for elders."
          checked={prefs.simpleMode}
          onChange={(v) => {
            set({ simpleMode: v });
          }}
        />
        <ToggleRow
          icon={<Type className="size-[18px]" />}
          label="Larger text"
          checked={accessibility.largeText}
          onChange={(v) => {
            setAccessibility({ ...accessibility, largeText: v });
          }}
        />
        <ToggleRow
          icon={<Contrast className="size-[18px]" />}
          label="High contrast"
          checked={accessibility.highContrast}
          onChange={(v) => {
            setAccessibility({ ...accessibility, highContrast: v });
          }}
        />
        <ToggleRow
          icon={<Accessibility className="size-[18px]" />}
          label="Reduce motion"
          checked={accessibility.reducedMotion}
          onChange={(v) => {
            setAccessibility({ ...accessibility, reducedMotion: v });
          }}
        />
        <ToggleRow
          icon={<Volume2 className="size-[18px]" />}
          label="Spoken guidance"
          description="Saathi talks you through an emergency."
          checked={prefs.voiceGuidance}
          onChange={(v) => {
            set({ voiceGuidance: v });
          }}
        />
        <ToggleRow
          icon={<CarProfile className="size-[18px]" />}
          label="Crash & fall detection"
          description="Feels a hard impact, asks “Are you OK?”, sends help if you can’t answer."
          checked={prefs.crashDetection}
          onChange={(v) => {
            set({ crashDetection: v });
          }}
        />
        <ToggleRow
          icon={<Smartphone className="size-[18px]" />}
          label="Shake to send SOS"
          description="Shake the phone hard three times."
          checked={prefs.shakeToSos}
          onChange={(v) => {
            set({ shakeToSos: v });
          }}
        />
      </div>

      <SectionLabel>Demo controls</SectionLabel>
      <div className="mb-6 space-y-4 rounded-[20px] bg-surface p-4 ring-1 ring-line">
        <ToggleRow
          icon={<MapPinned className="size-[18px]" />}
          label="Bengaluru demo location"
          description="Pins GPS to Koramangala 4th Block."
          checked={prefs.demoLocation}
          onChange={(v) => {
            set({ demoLocation: v });
          }}
        />
        <div>
          <p className="mb-2 flex items-center gap-2 text-[15px] font-semibold">
            <Wifi className="size-4 text-ink-3" /> Network
          </p>
          <Segmented
            label="Network simulation"
            value={prefs.network}
            onChange={(v) => {
              set({ network: v });
            }}
            options={[
              { value: 'auto', label: 'Real' },
              { value: 'weak', label: 'Weak 2G' },
              { value: 'offline', label: 'Offline' },
            ]}
          />
        </div>
        <div>
          <p className="mb-2 flex items-center gap-2 text-[15px] font-semibold">
            <Languages className="size-4 text-ink-3" /> Responder playback
          </p>
          <Segmented
            label="Playback speed"
            value={prefs.playbackSpeed}
            onChange={(v) => {
              set({ playbackSpeed: v });
            }}
            options={[
              { value: 1, label: 'Real time' },
              { value: 6, label: '6×' },
              { value: 12, label: '12×' },
            ]}
          />
        </div>
        <label className="block">
          <span className="mb-2 block text-[15px] font-semibold">
            Your name
          </span>
          <input
            value={prefs.userName}
            onChange={(e) => {
              set({ userName: e.target.value.slice(0, 24) });
            }}
            className="h-12 w-full rounded-[14px] bg-sunken px-4 text-[16px] outline-none focus:ring-2 focus:ring-help"
          />
        </label>
      </div>

      <Pressable
        onClick={() => {
          onClose();
          window.setTimeout(() => {
            raiseImpact('demo', 6.2);
          }, 350);
        }}
        className="mb-3 flex h-12 w-full items-center justify-center gap-2 rounded-[16px] bg-ink text-[15px] font-semibold text-white"
      >
        <CarProfile className="size-5" weight="fill" /> Simulate a crash (demo)
      </Pressable>
      <Pressable
        onClick={() => {
          clearDeviceData();
          set({ userName: 'Lakshmi' });
          window.localStorage.removeItem('saathi30.v1.onboarding');
          window.location.assign('/welcome');
        }}
        className="h-12 w-full rounded-[16px] text-[15px] font-semibold text-sos"
      >
        Reset demo & clear device data
      </Pressable>
    </Sheet>
  );
}
