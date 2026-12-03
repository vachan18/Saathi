import { useState, type SyntheticEvent } from 'react';
import {
  ArrowRight,
  Check,
  CheckCircle2,
  Globe,
  MapPin,
  PlayCircle,
  ShieldAlert,
  ShieldCheck,
  Trash2,
  UserPlus,
  Users,
} from 'lucide-react';
import { motion } from 'motion/react';
import { useNavigate } from 'react-router-dom';
import { useEmergency } from '@/app/EmergencyContext';
import { OnboardingOrbitPreview } from '@/components/onboarding/OnboardingOrbitPreview';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { SelectField, TextField } from '@/components/ui/FormField';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { getLocalizedStrings, SUPPORTED_LANGUAGES } from '@/lib/i18n';
import { APP_ROUTES } from '@/lib/routes';
import type { LanguageCode } from '@/types/emergency';
import { cn } from '@/utils/cn';

const LANGUAGE_OPTIONS = SUPPORTED_LANGUAGES.map((lang) => ({
  value: lang.code,
  label: `${lang.nativeName} (${lang.englishName})`,
}));

type OnboardingStepId = 1 | 2 | 3;

export function LandingPage() {
  useDocumentTitle('Welcome & Onboarding');
  const navigate = useNavigate();
  const {
    onboarding,
    contacts,
    locationState,
    setLanguage,
    markPermissionsExplained,
    completeOnboarding,
    addTrustedContact,
    removeTrustedContact,
    refreshLocation,
  } = useEmergency();

  const [activeStep, setActiveStep] = useState<OnboardingStepId>(1);
  const [contactName, setContactName] = useState('');
  const [contactPhone, setContactPhone] = useState('');
  const [contactRelationship, setContactRelationship] = useState('Family');
  const [nameError, setNameError] = useState<string | undefined>(undefined);
  const [phoneError, setPhoneError] = useState<string | undefined>(undefined);

  const strings = getLocalizedStrings(onboarding.language);

  // Derive setup progress strictly from actual completed requirements
  const languageReady = Boolean(onboarding.language);
  const locationReady = locationState.permission === 'granted';
  const contactsReady = contacts.length >= 1;

  const completedCount = [languageReady, locationReady, contactsReady].filter(
    Boolean
  ).length;
  const progressPercent = Math.round((completedCount / 3) * 100);
  const isSetupComplete = completedCount === 3;

  const stepsMeta = [
    { id: 1 as const, label: 'Language', complete: languageReady },
    { id: 2 as const, label: 'Location', complete: locationReady },
    { id: 3 as const, label: 'Contacts', complete: contactsReady },
  ];

  const handleAddContact = (event: SyntheticEvent<HTMLFormElement>) => {
    event.preventDefault();
    const result = addTrustedContact({
      name: contactName,
      phone: contactPhone,
      relationship: contactRelationship,
    });

    if (!result.valid) {
      setNameError(result.errors.name);
      setPhoneError(result.errors.phone);
      setActiveStep(3);
      return;
    }

    setNameError(undefined);
    setPhoneError(undefined);
    setContactName('');
    setContactPhone('');
    setContactRelationship('Family');
    setActiveStep(3);
  };

  const handleFinishOnboarding = () => {
    completeOnboarding();
    void navigate(APP_ROUTES.hub);
  };

  return (
    <div className="py-2 sm:py-4">
      <div className="grid gap-6 lg:grid-cols-[minmax(0,0.92fr)_minmax(0,1.08fr)] lg:items-stretch">
        {/* LEFT PANEL: Identity, Product Statement, Interactive Rescue Orbit & Derived Progress */}
        <section
          aria-label="SAATHI 30 identity and readiness overview"
          className="relative flex flex-col justify-between gap-6 overflow-hidden rounded-[20px] bg-navy p-6 text-white shadow-[var(--shadow-elevated)] sm:p-8"
        >
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-20 -right-20 h-72 w-72 rounded-full bg-emergency-red/12 blur-3xl"
          />

          <div className="relative space-y-6">
            {/* Identity & Statement */}
            <div>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="inline-flex items-center gap-2 rounded-full border border-navy-border bg-navy-elevated px-3 py-1 text-xs font-medium text-white/90">
                  <ShieldAlert
                    className="h-3.5 w-3.5 text-emergency-red"
                    aria-hidden="true"
                  />
                  <span>30-second emergency network</span>
                </div>

                {isSetupComplete ? (
                  <Badge
                    tone="success"
                    icon={
                      <CheckCircle2
                        className="h-3.5 w-3.5"
                        aria-hidden="true"
                      />
                    }
                  >
                    Setup Complete
                  </Badge>
                ) : (
                  <span className="text-xs font-medium text-secondary">
                    {String(completedCount)} of 3 ready
                  </span>
                )}
              </div>

              <h1 className="mt-5 text-3xl font-bold tracking-[-0.03em] text-white sm:text-4xl">
                SAATHI 30
              </h1>
              <p className="mt-2 text-base font-medium text-white/95 sm:text-lg">
                {strings.tagline}
              </p>
              <p className="mt-2 max-w-md text-sm leading-relaxed text-secondary">
                Set up your language, verify location access, and connect your
                first trusted contact so your circle can respond immediately.
              </p>
            </div>

            {/* Interactive Rescue Orbit Visualization (honest, zero invented responders) */}
            <OnboardingOrbitPreview
              locationState={locationState}
              contacts={contacts}
            />
          </div>

          {/* Derived Setup Progress */}
          <div className="relative space-y-3 rounded-[16px] border border-navy-border bg-navy-elevated/60 p-4">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-white">Setup progress</span>
              <span className="font-mono tabular-nums text-secondary">
                {String(progressPercent)}%
              </span>
            </div>

            <div
              role="progressbar"
              aria-label="Onboarding setup progress"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={progressPercent}
              className="h-2 w-full overflow-hidden rounded-full bg-navy"
            >
              <motion.div
                initial={false}
                animate={{ width: `${String(progressPercent)}%` }}
                transition={{ duration: 0.3, ease: 'easeOut' }}
                className={cn(
                  'h-full rounded-full transition-colors',
                  isSetupComplete ? 'bg-success-green' : 'bg-white'
                )}
              />
            </div>

            <ul className="grid grid-cols-3 gap-2 pt-1 text-[11px]">
              {stepsMeta.map((step) => (
                <li
                  key={step.id}
                  className={cn(
                    'flex items-center gap-1.5 rounded-[8px] border px-2 py-1.5',
                    step.complete
                      ? 'border-success-green/40 bg-success-green/10 text-emerald-200'
                      : 'border-navy-border bg-navy/60 text-secondary'
                  )}
                >
                  {step.complete ? (
                    <Check
                      className="h-3 w-3 shrink-0 text-success-green"
                      aria-hidden="true"
                    />
                  ) : (
                    <span
                      className="h-1.5 w-1.5 shrink-0 rounded-full bg-secondary/70"
                      aria-hidden="true"
                    />
                  )}
                  <span className="truncate font-medium">{step.label}</span>
                </li>
              ))}
            </ul>
          </div>
        </section>

        {/* RIGHT PANEL: Three Guided Setup Steps */}
        <section
          aria-label="Onboarding setup steps"
          className="flex flex-col justify-between gap-6 rounded-[20px] border border-border-light bg-white p-6 shadow-card sm:p-8"
        >
          <div className="space-y-6">
            {/* Step Progress Navigation */}
            <div>
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-lg font-semibold tracking-tight text-navy">
                  Guided setup
                </h2>
                <span className="text-xs font-medium text-secondary-accessible">
                  Step {String(activeStep)} of 3
                </span>
              </div>

              <div
                role="tablist"
                aria-label="Setup steps"
                className="mt-3 grid grid-cols-3 gap-2 rounded-[14px] bg-background p-1.5"
              >
                {stepsMeta.map((step) => {
                  const isActive = activeStep === step.id;
                  return (
                    <button
                      key={step.id}
                      type="button"
                      role="tab"
                      aria-selected={isActive}
                      onClick={() => {
                        setActiveStep(step.id);
                      }}
                      className={cn(
                        'relative flex min-h-10 items-center justify-center gap-1.5 rounded-[10px] px-2.5 py-2 text-xs font-semibold transition-colors',
                        isActive
                          ? 'text-navy'
                          : 'text-secondary-accessible hover:text-navy'
                      )}
                    >
                      {isActive ? (
                        <motion.span
                          layoutId="onboarding-step-pill"
                          transition={{
                            type: 'spring',
                            stiffness: 420,
                            damping: 32,
                          }}
                          className="absolute inset-0 rounded-[10px] bg-white shadow-sm"
                        />
                      ) : null}
                      <span className="relative z-10 flex items-center gap-1.5">
                        {step.complete ? (
                          <CheckCircle2
                            className="h-3.5 w-3.5 text-success-green"
                            aria-hidden="true"
                          />
                        ) : (
                          <span className="flex h-4 w-4 items-center justify-center rounded-full border border-current text-[10px]">
                            {String(step.id)}
                          </span>
                        )}
                        <span>{step.label}</span>
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Guided Step 1: Language Selection */}
            <motion.div
              animate={{
                borderColor: activeStep === 1 ? '#101B2D' : '#E2E8F0',
              }}
              transition={{ duration: 0.2 }}
              onFocus={() => {
                setActiveStep(1);
              }}
              onClick={() => {
                setActiveStep(1);
              }}
              className={cn(
                'rounded-[16px] border p-5 transition-shadow',
                activeStep === 1 ? 'bg-white shadow-card' : 'bg-background/50'
              )}
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <Globe className="h-4 w-4 text-navy" aria-hidden="true" />
                  <h3 className="text-base font-semibold text-navy">
                    1. Language selection
                  </h3>
                </div>
                <Badge tone="success">Selected</Badge>
              </div>
              <p className="mt-1 text-sm text-secondary-accessible">
                Choose the language used for emergency prompts and SOS actions.
              </p>
              <div className="mt-3.5 flex flex-col gap-3 sm:flex-row sm:items-end">
                <div className="flex-1">
                  <SelectField
                    label="Preferred Language"
                    options={LANGUAGE_OPTIONS}
                    value={onboarding.language}
                    onChange={(event) => {
                      setLanguage(event.target.value as LanguageCode);
                      setActiveStep(2);
                    }}
                  />
                </div>
                {activeStep === 1 ? (
                  <Button
                    type="button"
                    variant="secondary"
                    size="sm"
                    onClick={(event) => {
                      event.stopPropagation();
                      setActiveStep(2);
                    }}
                  >
                    Continue
                  </Button>
                ) : null}
              </div>
            </motion.div>

            {/* Guided Step 2: Location Permission */}
            <motion.div
              animate={{
                borderColor: activeStep === 2 ? '#101B2D' : '#E2E8F0',
              }}
              transition={{ duration: 0.2 }}
              onFocus={() => {
                setActiveStep(2);
              }}
              onClick={() => {
                setActiveStep(2);
              }}
              className={cn(
                'rounded-[16px] border p-5 transition-shadow',
                activeStep === 2 ? 'bg-white shadow-card' : 'bg-background/50'
              )}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <ShieldCheck
                    className="h-4 w-4 text-success-green"
                    aria-hidden="true"
                  />
                  <h3 className="text-base font-semibold text-navy">
                    2. Location permission
                  </h3>
                </div>
                {locationState.permission === 'granted' ? (
                  <Badge tone="success">GPS Granted</Badge>
                ) : locationState.permission === 'denied' ? (
                  <Badge tone="emergency">GPS Denied</Badge>
                ) : (
                  <Badge tone="neutral">Required for auto-GPS</Badge>
                )}
              </div>

              <p className="mt-1.5 text-sm leading-relaxed text-secondary-accessible">
                Shared only with your trusted contacts and responders during an
                active SOS. If denied, you can still trigger SOS with a manual
                landmark.
              </p>

              <div className="mt-3.5 flex flex-wrap items-center gap-3">
                <Button
                  variant={locationReady ? 'secondary' : 'primary'}
                  size="sm"
                  isLoading={locationState.isCapturing}
                  onClick={(event) => {
                    event.stopPropagation();
                    markPermissionsExplained();
                    void refreshLocation();
                    setActiveStep(3);
                  }}
                  leftIcon={<MapPin className="h-4 w-4" aria-hidden="true" />}
                >
                  Enable &amp; Test Location
                </Button>
                {locationState.errorMessage ? (
                  <p
                    role="alert"
                    className="text-xs font-medium text-emergency-red-hover"
                  >
                    {locationState.errorMessage}
                  </p>
                ) : null}
              </div>
            </motion.div>

            {/* Guided Step 3: Trusted Contacts */}
            <motion.div
              animate={{
                borderColor: activeStep === 3 ? '#101B2D' : '#E2E8F0',
              }}
              transition={{ duration: 0.2 }}
              onFocus={() => {
                setActiveStep(3);
              }}
              onClick={() => {
                setActiveStep(3);
              }}
              className={cn(
                'rounded-[16px] border p-5 transition-shadow',
                activeStep === 3 ? 'bg-white shadow-card' : 'bg-background/50'
              )}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <Users
                    className="h-4 w-4 text-emergency-red"
                    aria-hidden="true"
                  />
                  <h3 className="text-base font-semibold text-navy">
                    3. Trusted contacts
                  </h3>
                </div>
                <Badge tone={contactsReady ? 'success' : 'neutral'}>
                  {String(contacts.length)} Added
                </Badge>
              </div>
              <p className="mt-1 text-sm text-secondary-accessible">
                Add 1–5 people to alert first in your Inner Orbit.
              </p>

              <form
                onSubmit={handleAddContact}
                noValidate
                className="mt-3.5 space-y-3"
              >
                <TextField
                  label="Contact Name"
                  placeholder="e.g. Meera Sharma"
                  value={contactName}
                  onChange={(event) => {
                    setContactName(event.target.value);
                  }}
                  error={nameError}
                  required
                />
                <div className="grid gap-3 sm:grid-cols-2">
                  <TextField
                    label="Phone Number"
                    type="tel"
                    placeholder="+91 98765 43210"
                    value={contactPhone}
                    onChange={(event) => {
                      setContactPhone(event.target.value);
                    }}
                    error={phoneError}
                    required
                  />
                  <TextField
                    label="Relationship"
                    placeholder="Family, Friend, Neighbor"
                    value={contactRelationship}
                    onChange={(event) => {
                      setContactRelationship(event.target.value);
                    }}
                  />
                </div>

                <Button
                  type="submit"
                  variant="secondary"
                  size="sm"
                  leftIcon={<UserPlus className="h-4 w-4" aria-hidden="true" />}
                >
                  Add Trusted Contact
                </Button>
              </form>

              {contacts.length > 0 ? (
                <ul
                  aria-label="Added trusted contacts"
                  className="mt-4 divide-y divide-border-light rounded-[12px] border border-border-light bg-white"
                >
                  {contacts.map((contact) => (
                    <li
                      key={contact.id}
                      className="flex items-center justify-between gap-3 px-3.5 py-2.5 text-sm"
                    >
                      <div>
                        <p className="font-semibold text-navy">
                          {contact.name}
                        </p>
                        <p className="text-xs text-secondary-accessible">
                          {contact.phone} ({contact.relationship})
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          removeTrustedContact(contact.id);
                        }}
                        aria-label={`Remove ${contact.name}`}
                        className="inline-flex h-9 w-9 items-center justify-center rounded-[var(--radius-sm)] text-secondary-accessible transition-colors hover:bg-emergency-red-tint hover:text-emergency-red-hover"
                      >
                        <Trash2 className="h-4 w-4" aria-hidden="true" />
                      </button>
                    </li>
                  ))}
                </ul>
              ) : null}
            </motion.div>
          </div>

          {/* Primary Actions Footer */}
          <div className="space-y-3 border-t border-border-light pt-5">
            <div className="flex flex-col gap-3 sm:flex-row">
              <Button
                variant={isSetupComplete ? 'emergency' : 'primary'}
                size="lg"
                fullWidth
                onClick={handleFinishOnboarding}
                leftIcon={<ArrowRight className="h-5 w-5" aria-hidden="true" />}
              >
                Open Readiness Hub
              </Button>
              <Button
                variant="secondary"
                size="lg"
                onClick={() => {
                  void navigate(APP_ROUTES.simulator);
                }}
                leftIcon={<PlayCircle className="h-5 w-5" aria-hidden="true" />}
              >
                Preview Rescue Simulator
              </Button>
            </div>
            {!isSetupComplete ? (
              <p className="text-xs text-secondary-accessible">
                Complete location permission and add at least one trusted
                contact for full readiness, or open the hub to explore.
              </p>
            ) : null}
          </div>
        </section>
      </div>
    </div>
  );
}
