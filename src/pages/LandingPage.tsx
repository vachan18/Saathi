import { useState, type SyntheticEvent } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  Globe,
  MapPin,
  PlayCircle,
  ShieldCheck,
  Trash2,
  UserPlus,
  Users,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useEmergency } from '@/app/EmergencyContext';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { SelectField, TextField } from '@/components/ui/FormField';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { getLocalizedStrings, SUPPORTED_LANGUAGES } from '@/lib/i18n';
import { APP_ROUTES } from '@/lib/routes';
import type { LanguageCode } from '@/types/emergency';

const LANGUAGE_OPTIONS = SUPPORTED_LANGUAGES.map((lang) => ({
  value: lang.code,
  label: `${lang.nativeName} (${lang.englishName})`,
}));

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

  const [contactName, setContactName] = useState('');
  const [contactPhone, setContactPhone] = useState('');
  const [contactRelationship, setContactRelationship] = useState('Family');
  const [nameError, setNameError] = useState<string | undefined>(undefined);
  const [phoneError, setPhoneError] = useState<string | undefined>(undefined);

  const strings = getLocalizedStrings(onboarding.language);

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
      return;
    }

    setNameError(undefined);
    setPhoneError(undefined);
    setContactName('');
    setContactPhone('');
    setContactRelationship('Family');
  };

  const handleFinishOnboarding = () => {
    completeOnboarding();
    void navigate(APP_ROUTES.hub);
  };

  return (
    <div className="space-y-8 py-4 sm:py-8">
      <section className="rounded-[var(--radius-xl)] bg-navy px-6 py-10 text-white shadow-card sm:px-10 sm:py-12">
        <div className="flex flex-wrap items-center gap-2">
          <Badge
            tone="emergency"
            className="border-none bg-emergency-red/20 text-white"
          >
            PS-1 • Emergency Help in 30 Seconds
          </Badge>
          {onboarding.completed ? (
            <Badge
              tone="success"
              icon={<CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />}
            >
              Setup Complete
            </Badge>
          ) : null}
        </div>

        <h1 className="mt-4 text-3xl font-bold tracking-tight sm:text-4xl">
          SAATHI 30
        </h1>
        <p className="mt-2 max-w-xl text-base text-secondary sm:text-lg">
          {strings.tagline}
        </p>
        <p className="mt-4 max-w-2xl text-sm leading-relaxed text-white/80">
          Set up your preferred language, review how permissions protect your
          privacy, and add at least one Trusted Contact so your Inner Orbit can
          be alerted immediately in an emergency.
        </p>

        <div className="mt-8 flex flex-col gap-3 sm:flex-row">
          <Button
            variant="emergency"
            size="lg"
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
      </section>

      <section
        aria-label="Onboarding setup steps"
        className="grid gap-6 lg:grid-cols-2"
      >
        {/* Step 1 & 2: Language & Permission Explanation */}
        <div className="space-y-6">
          <Card>
            <div className="flex items-center gap-2">
              <Globe className="h-5 w-5 text-navy" aria-hidden="true" />
              <h2 className="text-lg font-semibold text-navy">
                1. Language Selection
              </h2>
            </div>
            <p className="mt-1 text-sm text-secondary-accessible">
              Choose your preferred interface language for emergency prompts and
              SOS actions.
            </p>
            <div className="mt-4">
              <SelectField
                label="Preferred Language"
                options={LANGUAGE_OPTIONS}
                value={onboarding.language}
                onChange={(event) => {
                  setLanguage(event.target.value as LanguageCode);
                }}
              />
            </div>
          </Card>

          <Card>
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <ShieldCheck
                  className="h-5 w-5 text-success-green"
                  aria-hidden="true"
                />
                <h2 className="text-lg font-semibold text-navy">
                  2. Permission Explanation
                </h2>
              </div>
              {locationState.permission === 'granted' ? (
                <Badge tone="success">GPS Granted</Badge>
              ) : locationState.permission === 'denied' ? (
                <Badge tone="emergency">GPS Denied</Badge>
              ) : (
                <Badge tone="neutral">Optional Pre-Check</Badge>
              )}
            </div>
            <ul className="mt-3 space-y-2 text-sm text-secondary-accessible">
              <li>
                <strong className="text-navy">Location (GPS):</strong> Only
                shared with your Trusted Contacts and active responders during
                an emergency. If denied, SOS still activates with a manual
                landmark.
              </li>
              <li>
                <strong className="text-navy">Network &amp; SMS:</strong> Alerts
                are sent over the internet when online; if offline, SAATHI 30
                provides 112 calling and pre-filled SMS alternatives.
              </li>
            </ul>

            <div className="mt-4 flex flex-wrap items-center gap-3">
              <Button
                variant="primary"
                size="sm"
                isLoading={locationState.isCapturing}
                onClick={() => {
                  markPermissionsExplained();
                  void refreshLocation();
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
          </Card>
        </div>

        {/* Step 3: Trusted Contact Setup */}
        <Card>
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Users
                className="h-5 w-5 text-emergency-red"
                aria-hidden="true"
              />
              <h2 className="text-lg font-semibold text-navy">
                3. Trusted Contact Setup
              </h2>
            </div>
            <Badge tone={contacts.length > 0 ? 'success' : 'neutral'}>
              {String(contacts.length)} Added
            </Badge>
          </div>
          <p className="mt-1 text-sm text-secondary-accessible">
            Add 1–5 people who should receive your emergency alert and live
            location first.
          </p>

          <form
            onSubmit={handleAddContact}
            noValidate
            className="mt-4 space-y-3"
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
              className="mt-5 divide-y divide-border-light rounded-[var(--radius-md)] border border-border-light"
            >
              {contacts.map((contact) => (
                <li
                  key={contact.id}
                  className="flex items-center justify-between gap-3 px-3.5 py-2.5 text-sm"
                >
                  <div>
                    <p className="font-semibold text-navy">{contact.name}</p>
                    <p className="text-xs text-secondary-accessible">
                      {contact.phone} • {contact.relationship}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      removeTrustedContact(contact.id);
                    }}
                    aria-label={`Remove ${contact.name}`}
                    className="inline-flex h-9 w-9 items-center justify-center rounded-[var(--radius-sm)] text-secondary-accessible hover:bg-emergency-red-tint hover:text-emergency-red-hover"
                  >
                    <Trash2 className="h-4 w-4" aria-hidden="true" />
                  </button>
                </li>
              ))}
            </ul>
          ) : null}
        </Card>
      </section>
    </div>
  );
}
