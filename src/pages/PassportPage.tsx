import { useState, type SyntheticEvent } from 'react';
import {
  CheckCircle2,
  Droplets,
  FileHeart,
  HeartPulse,
  Lock,
  Phone,
  ShieldAlert,
  ShieldCheck,
  Unlock,
  UserCheck,
} from 'lucide-react';
import { useEmergency } from '@/app/EmergencyContext';
import { FadeIn } from '@/components/motion/MotionPrimitives';
import { EmptyState } from '@/components/feedback/StateViews';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { SelectField, SwitchField, TextField } from '@/components/ui/FormField';
import { ToastBanner } from '@/components/ui/Toast';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { SUPPORTED_LANGUAGES } from '@/lib/i18n';
import { sanitizePlainText } from '@/lib/validation';
import type { LanguageCode } from '@/types/emergency';
import { cn } from '@/utils/cn';

const BLOOD_GROUP_OPTIONS = [
  { value: '', label: 'Select blood group' },
  { value: 'O+', label: 'O+' },
  { value: 'O-', label: 'O-' },
  { value: 'A+', label: 'A+' },
  { value: 'A-', label: 'A-' },
  { value: 'B+', label: 'B+' },
  { value: 'B-', label: 'B-' },
  { value: 'AB+', label: 'AB+' },
  { value: 'AB-', label: 'AB-' },
] as const;

const LANGUAGE_OPTIONS = SUPPORTED_LANGUAGES.map((lang) => ({
  value: lang.code,
  label: `${lang.nativeName} (${lang.englishName})`,
}));

export function PassportPage() {
  useDocumentTitle('Digital Emergency Passport');
  const {
    onboarding,
    contacts,
    passport,
    passportAuthorized,
    passportPersistenceMode,
    savePassport,
    revokePassportSharing,
    deletePassport,
    setPassportAuthorized,
  } = useEmergency();

  interface PassportFormDraft {
    readonly fullName?: string;
    readonly bloodGroup?: string;
    readonly emergencyContactName?: string;
    readonly emergencyContactPhone?: string;
    readonly allergies?: string;
    readonly medicalInfo?: string;
    readonly preferredLanguage?: LanguageCode;
    readonly shareDuringSos?: boolean;
  }

  const [draft, setDraft] = useState<PassportFormDraft>({});

  // SEC-01: Hydrate form fields from async server state while preserving any unsaved user edits.
  // First-time responder sharing defaults to OFF (false) and requires explicit opt-in.
  const fullName = draft.fullName ?? passport?.fullName ?? '';
  const bloodGroup = draft.bloodGroup ?? passport?.bloodGroup ?? '';
  const emergencyContactName =
    draft.emergencyContactName ?? passport?.emergencyContactName ?? '';
  const emergencyContactPhone =
    draft.emergencyContactPhone ?? passport?.emergencyContactPhone ?? '';
  const allergies = draft.allergies ?? passport?.allergies ?? '';
  const medicalInfo = draft.medicalInfo ?? passport?.medicalInfo ?? '';
  const preferredLanguage: LanguageCode =
    draft.preferredLanguage ??
    passport?.preferredLanguage ??
    onboarding.language;
  const shareDuringSos =
    draft.shareDuringSos ?? passport?.shareDuringSos ?? false;

  const updateDraft = <K extends keyof PassportFormDraft>(
    field: K,
    value: PassportFormDraft[K]
  ) => {
    setDraft((prev) => ({ ...prev, [field]: value }));
  };
  const [nameError, setNameError] = useState<string | undefined>(undefined);
  const [saveError, setSaveError] = useState<string | undefined>(undefined);
  const [isSaving, setIsSaving] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Check if entered/saved emergency contact matches a verified Trusted Circle contact
  const activeContactPhone = (
    passport?.emergencyContactPhone ?? emergencyContactPhone
  ).trim();
  const matchedTrustedContact = activeContactPhone
    ? contacts.find((c) => c.phone.trim() === activeContactPhone)
    : undefined;

  // Derive medical profile completion strictly from real fields
  const completionChecks = [
    Boolean((passport?.fullName ?? fullName).trim()),
    Boolean((passport?.bloodGroup ?? bloodGroup).trim()),
    Boolean(
      (passport?.emergencyContactName ?? emergencyContactName).trim() &&
      (passport?.emergencyContactPhone ?? emergencyContactPhone).trim()
    ),
    Boolean((passport?.allergies ?? allergies).trim()),
    Boolean((passport?.medicalInfo ?? medicalInfo).trim()),
  ];
  const completedFieldsCount = completionChecks.filter(Boolean).length;
  const completionPercent = Math.round((completedFieldsCount / 5) * 100);

  const handleSubmit = async (event: SyntheticEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSaveError(undefined);
    const cleanName = sanitizePlainText(fullName, 60);
    if (!cleanName) {
      setNameError('Full name is required for responder identification.');
      return;
    }

    setNameError(undefined);
    setIsSaving(true);
    try {
      const result = await savePassport({
        fullName: cleanName,
        bloodGroup,
        emergencyContactName: sanitizePlainText(emergencyContactName, 60),
        emergencyContactPhone: sanitizePlainText(emergencyContactPhone, 20),
        allergies: sanitizePlainText(allergies, 140),
        medicalInfo: sanitizePlainText(medicalInfo, 240),
        preferredLanguage,
        shareDuringSos,
        updatedAt: Date.now(),
      });
      if (!result.ok) {
        setSaveError(
          result.error ??
            'Authentication is required to save your Emergency Passport.'
        );
        return;
      }
      setDraft({});
      setPassportAuthorized(true);
      setToastMessage(
        result.persistedToServer
          ? 'Digital Emergency Passport saved to authenticated account.'
          : 'Emergency Passport active for this session only (not stored in localStorage).'
      );
    } catch {
      setSaveError(
        'Could not save your Emergency Passport. Please check your entries and try again.'
      );
    } finally {
      setIsSaving(false);
    }
  };

  const handleRevokeAndDelete = async () => {
    setSaveError(undefined);
    const revokeRes = await revokePassportSharing();
    if (!revokeRes.ok) {
      setSaveError(
        revokeRes.error ?? 'Could not revoke Emergency Passport sharing.'
      );
      return;
    }
    const deleteRes = await deletePassport();
    if (!deleteRes.ok) {
      setSaveError(deleteRes.error ?? 'Could not delete Emergency Passport.');
      return;
    }
    setDraft({});
    setToastMessage('Emergency Passport sharing revoked and record deleted.');
  };

  return (
    <div className="space-y-8">
      {/* 1. HEADER */}
      <header className="flex flex-wrap items-start justify-between gap-4 border-b border-border-light pb-5">
        <div>
          <h1 className="text-3xl font-bold tracking-[-0.025em] text-navy">
            Digital Emergency Passport
          </h1>
          <p className="mt-1.5 max-w-2xl text-sm text-secondary-accessible">
            Your essential medical identity and responder sharing preferences,
            protected by explicit authorization controls.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Badge
            tone={passportAuthorized ? 'success' : 'warning'}
            className="transition-colors duration-[var(--motion-duration-fast)] ease-[var(--motion-ease-standard)]"
            icon={
              passportAuthorized ? (
                <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
              ) : (
                <Lock className="h-3.5 w-3.5" aria-hidden="true" />
              )
            }
          >
            {passportAuthorized ? 'Authorized View' : 'Privacy Locked'}
          </Badge>

          {passport ? (
            <Button
              variant="secondary"
              size="sm"
              onClick={() => {
                setPassportAuthorized(!passportAuthorized);
              }}
              leftIcon={
                passportAuthorized ? (
                  <Lock className="h-4 w-4" aria-hidden="true" />
                ) : (
                  <Unlock className="h-4 w-4" aria-hidden="true" />
                )
              }
            >
              {passportAuthorized ? 'Lock Passport' : 'Authorize Passport View'}
            </Button>
          ) : null}
        </div>
      </header>

      <div className="grid gap-8 lg:grid-cols-12 lg:items-start">
        {/* 2. IDENTITY PREVIEW (Left 5 columns on desktop) */}
        <aside
          aria-label="Digital Medical Identity Card"
          className="space-y-4 lg:col-span-5"
        >
          {!passport ? (
            <FadeIn key="passport-empty">
              <EmptyState
                title="No Emergency Passport Saved"
                description="Voluntarily add your blood group, allergies, emergency contact, and medical notes."
                icon={<FileHeart className="h-6 w-6" aria-hidden="true" />}
              />
            </FadeIn>
          ) : !passportAuthorized ? (
            <FadeIn key="passport-locked">
              <section
                role="region"
                aria-label="Protected Passport Notice"
                className="rounded-[20px] border border-warning-amber/40 bg-warning-amber-tint/70 p-6 shadow-card"
              >
                <div className="flex items-start gap-3">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-warning-amber/15 text-warning-amber">
                    <Lock className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <div className="space-y-1">
                    <h2 className="text-base font-semibold text-navy">
                      Sensitive Medical Details Protected
                    </h2>
                    <p className="text-sm text-secondary-accessible">
                      Medical details for <strong>{passport.fullName}</strong>{' '}
                      are locked. Authorize access to view or update this
                      passport.
                    </p>
                  </div>
                </div>

                <div className="mt-5">
                  <Button
                    variant="primary"
                    size="md"
                    fullWidth
                    onClick={() => {
                      setPassportAuthorized(true);
                    }}
                    leftIcon={
                      <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                    }
                  >
                    Authorize View
                  </Button>
                </div>
              </section>
            </FadeIn>
          ) : (
            <FadeIn key="passport-authorized">
              <section
                aria-label="Active Medical Identity Card"
                className="overflow-hidden rounded-[20px] border border-navy-border bg-navy text-white shadow-[var(--shadow-elevated)]"
              >
                {/* Card Top Strip */}
                <div className="flex items-center justify-between gap-3 border-b border-navy-border px-6 py-4">
                  <div className="flex items-center gap-2">
                    <HeartPulse
                      className="h-4 w-4 text-emergency-red"
                      aria-hidden="true"
                    />
                    <span className="text-xs font-semibold tracking-tight text-white/90">
                      Medical Identity
                    </span>
                  </div>
                  <Badge tone={passport.shareDuringSos ? 'success' : 'neutral'}>
                    {passport.shareDuringSos
                      ? 'SOS Sharing Enabled'
                      : 'Private Only'}
                  </Badge>
                </div>

                {/* Identity Body */}
                <div className="space-y-5 p-6">
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <p className="text-xs font-medium text-secondary">
                        Emergency Passport active for {passport.fullName}
                        {passport.bloodGroup ? ` (${passport.bloodGroup})` : ''}
                        .
                      </p>
                      <h2 className="mt-1 text-2xl font-bold tracking-tight text-white">
                        {passport.fullName}
                      </h2>
                    </div>

                    {passport.bloodGroup ? (
                      <span className="inline-flex items-center gap-1 rounded-[12px] border border-emergency-red/40 bg-emergency-red/15 px-3 py-1.5 text-sm font-bold text-white">
                        <Droplets
                          className="h-4 w-4 text-emergency-red"
                          aria-hidden="true"
                        />
                        {passport.bloodGroup}
                      </span>
                    ) : null}
                  </div>

                  {/* Medical Details Grid */}
                  <dl className="grid gap-3 rounded-[14px] border border-navy-border bg-navy-elevated/70 p-4 text-xs">
                    <div className="flex items-start justify-between gap-3">
                      <dt className="text-secondary">Allergies</dt>
                      <dd className="text-right font-medium text-white">
                        {passport.allergies || 'None reported'}
                      </dd>
                    </div>
                    <div className="flex items-start justify-between gap-3 border-t border-navy-border pt-2.5">
                      <dt className="text-secondary">Medical notes</dt>
                      <dd className="text-right font-medium text-white">
                        {passport.medicalInfo || 'None reported'}
                      </dd>
                    </div>
                    <div className="flex items-start justify-between gap-3 border-t border-navy-border pt-2.5">
                      <dt className="text-secondary">Emergency contact</dt>
                      <dd className="text-right font-medium text-white">
                        {passport.emergencyContactName
                          ? `${passport.emergencyContactName} (${passport.emergencyContactPhone || 'No number'})`
                          : 'Not set'}
                      </dd>
                    </div>
                    <div className="flex items-start justify-between gap-3 border-t border-navy-border pt-2.5">
                      <dt className="text-secondary">Sharing during SOS</dt>
                      <dd className="text-right font-medium text-white">
                        {passport.shareDuringSos
                          ? 'Enabled for accepted responders'
                          : 'Disabled (Private)'}
                      </dd>
                    </div>
                  </dl>

                  {/* Medical Profile Completion */}
                  <div className="space-y-2">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-medium text-secondary">
                        Profile completeness
                      </span>
                      <span className="font-mono tabular-nums text-white">
                        {String(completedFieldsCount)}/5 (
                        {String(completionPercent)}
                        %)
                      </span>
                    </div>
                    <div className="h-1.5 w-full overflow-hidden rounded-full bg-navy-elevated">
                      <div
                        style={{
                          transform: `scaleX(${String(completionPercent / 100)})`,
                        }}
                        className={cn(
                          'h-full w-full origin-left rounded-full transition-[transform,background-color] duration-[var(--motion-duration-moderate)] ease-[var(--motion-ease-standard)]',
                          completionPercent === 100
                            ? 'bg-success-green'
                            : 'bg-white'
                        )}
                      />
                    </div>
                  </div>
                </div>
              </section>
            </FadeIn>
          )}
        </aside>

        {/* 3–7. STRUCTURED EDITOR & PRIVACY CONTROLS (Right 7 columns on desktop) */}
        <div className="lg:col-span-7">
          {!passport || passportAuthorized ? (
            <form
              onSubmit={(event) => {
                void handleSubmit(event);
              }}
              noValidate
              className="divide-y divide-border-light rounded-[20px] border border-border-light bg-white shadow-card"
            >
              {/* 3. Personal Information */}
              <section aria-label="Personal information" className="p-6">
                <h2 className="text-base font-semibold text-navy">
                  Personal information
                </h2>
                <p className="mt-0.5 text-xs text-secondary-accessible">
                  Used to identify you clearly to responders.
                </p>

                <div className="mt-4 grid gap-4 sm:grid-cols-2">
                  <TextField
                    label="Full Name"
                    placeholder="e.g. Priya Sharma"
                    value={fullName}
                    onChange={(event) => {
                      updateDraft('fullName', event.target.value);
                    }}
                    error={nameError}
                    required
                  />
                  <SelectField
                    label="Blood Group"
                    options={BLOOD_GROUP_OPTIONS}
                    value={bloodGroup}
                    onChange={(event) => {
                      updateDraft('bloodGroup', event.target.value);
                    }}
                  />
                </div>

                <div className="mt-4">
                  <SelectField
                    label="Preferred Language"
                    options={LANGUAGE_OPTIONS}
                    value={preferredLanguage}
                    onChange={(event) => {
                      updateDraft(
                        'preferredLanguage',
                        event.target.value as LanguageCode
                      );
                    }}
                  />
                </div>
              </section>

              {/* 4. Medical Information */}
              <section aria-label="Medical information" className="p-6">
                <h2 className="text-base font-semibold text-navy">
                  Medical information
                </h2>
                <p className="mt-0.5 text-xs text-secondary-accessible">
                  Optional health context that helps first responders act
                  safely.
                </p>

                <div className="mt-4 space-y-4">
                  <TextField
                    label="Voluntarily Provided Allergies"
                    placeholder="e.g. Penicillin, Peanuts"
                    value={allergies}
                    onChange={(event) => {
                      updateDraft('allergies', event.target.value);
                    }}
                  />
                  <TextField
                    label="Relevant Medical Information"
                    placeholder="e.g. Asthma inhaler in front pocket"
                    value={medicalInfo}
                    onChange={(event) => {
                      updateDraft('medicalInfo', event.target.value);
                    }}
                  />
                </div>
              </section>

              {/* 5. Emergency Contact */}
              <section aria-label="Emergency contact" className="p-6">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h2 className="text-base font-semibold text-navy">
                      Emergency contact
                    </h2>
                    <p className="mt-0.5 text-xs text-secondary-accessible">
                      Primary person responders can call if you are unable to
                      speak.
                    </p>
                  </div>

                  {matchedTrustedContact ? (
                    <Badge
                      tone={
                        matchedTrustedContact.status === 'verified'
                          ? 'success'
                          : 'neutral'
                      }
                      icon={
                        <UserCheck className="h-3.5 w-3.5" aria-hidden="true" />
                      }
                    >
                      {matchedTrustedContact.status === 'verified'
                        ? 'Verified in Trusted Circle'
                        : 'Pending Circle Verification'}
                    </Badge>
                  ) : null}
                </div>

                <div className="mt-4 grid gap-4 sm:grid-cols-2">
                  <TextField
                    label="Emergency Contact Name"
                    placeholder="e.g. Meera Sharma"
                    value={emergencyContactName}
                    onChange={(event) => {
                      updateDraft('emergencyContactName', event.target.value);
                    }}
                  />
                  <TextField
                    label="Emergency Contact Phone"
                    type="tel"
                    placeholder="+91 98765 43210"
                    value={emergencyContactPhone}
                    onChange={(event) => {
                      updateDraft('emergencyContactPhone', event.target.value);
                    }}
                  />
                </div>
              </section>

              {/* 6. Privacy & Access Control */}
              <section aria-label="Privacy and access control" className="p-6">
                <h2 className="text-base font-semibold text-navy">
                  Privacy and access control
                </h2>
                <p className="mt-1 text-xs leading-relaxed text-secondary-accessible">
                  Your passport is locked behind explicit view authorization on
                  this device. When sharing is enabled, only your name, blood
                  group, allergies, medical notes, and emergency contact are
                  shared — and only with accepted responders during an active
                  SOS.
                </p>

                <div className="mt-4 space-y-4">
                  <SwitchField
                    label="Share Passport with Accepted Responders During SOS"
                    description="When disabled, medical details remain private even during an active emergency."
                    checked={shareDuringSos}
                    onCheckedChange={(checked) => {
                      updateDraft('shareDuringSos', checked);
                    }}
                  />

                  {passport ? (
                    <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-emergency-red/20 bg-emergency-red-tint/40 p-3.5">
                      <p className="text-xs text-secondary-accessible">
                        Revoke responder access immediately and purge your
                        medical passport record.
                      </p>
                      <Button
                        type="button"
                        variant="secondary"
                        size="sm"
                        onClick={() => {
                          void handleRevokeAndDelete();
                        }}
                      >
                        Revoke & Delete Passport
                      </Button>
                    </div>
                  ) : null}
                </div>
              </section>

              {/* 7. Save Experience */}
              <div className="space-y-3 bg-background/50 p-6">
                {saveError ? (
                  <p
                    role="alert"
                    className="animate-saathi-fade-up flex items-center gap-2 text-xs font-medium text-emergency-red-hover"
                  >
                    <ShieldAlert
                      className="h-4 w-4 shrink-0"
                      aria-hidden="true"
                    />
                    <span>{saveError}</span>
                  </p>
                ) : null}

                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-2 text-xs text-secondary-accessible">
                    <Phone className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>
                      {passportPersistenceMode === 'authenticated_server'
                        ? 'Protected by authenticated server-side access control. Never stored in localStorage.'
                        : 'Session-only in-memory mode. Never stored in browser localStorage.'}
                    </span>
                  </div>

                  <Button
                    type="submit"
                    variant="primary"
                    size="md"
                    isLoading={isSaving}
                    leftIcon={
                      <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                    }
                  >
                    Save Emergency Passport
                  </Button>
                </div>
              </div>
            </form>
          ) : null}
        </div>
      </div>

      <ToastBanner
        message={toastMessage}
        tone="success"
        onDismiss={() => {
          setToastMessage(null);
        }}
      />
    </div>
  );
}
