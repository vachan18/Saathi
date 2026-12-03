import { useState, type SyntheticEvent } from 'react';
import { FileHeart, Lock, ShieldCheck, Unlock } from 'lucide-react';
import { useEmergency } from '@/app/EmergencyContext';
import { EmptyState } from '@/components/feedback/StateViews';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { SelectField, SwitchField, TextField } from '@/components/ui/FormField';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { SUPPORTED_LANGUAGES } from '@/lib/i18n';
import { sanitizePlainText } from '@/lib/validation';
import type { LanguageCode } from '@/types/emergency';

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
    passport,
    passportAuthorized,
    savePassport,
    setPassportAuthorized,
  } = useEmergency();

  const [fullName, setFullName] = useState(passport?.fullName ?? '');
  const [bloodGroup, setBloodGroup] = useState(passport?.bloodGroup ?? '');
  const [emergencyContactName, setEmergencyContactName] = useState(
    passport?.emergencyContactName ?? ''
  );
  const [emergencyContactPhone, setEmergencyContactPhone] = useState(
    passport?.emergencyContactPhone ?? ''
  );
  const [allergies, setAllergies] = useState(passport?.allergies ?? '');
  const [medicalInfo, setMedicalInfo] = useState(passport?.medicalInfo ?? '');
  const [preferredLanguage, setPreferredLanguage] = useState<LanguageCode>(
    passport?.preferredLanguage ?? onboarding.language
  );
  const [shareDuringSos, setShareDuringSos] = useState(
    passport?.shareDuringSos ?? true
  );
  const [nameError, setNameError] = useState<string | undefined>(undefined);

  const handleSubmit = (event: SyntheticEvent<HTMLFormElement>) => {
    event.preventDefault();
    const cleanName = sanitizePlainText(fullName, 60);
    if (!cleanName) {
      setNameError('Full name is required for responder identification.');
      return;
    }
    setNameError(undefined);
    savePassport({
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
    setPassportAuthorized(true);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-navy">
            Digital Emergency Passport
          </h1>
          <p className="mt-1 text-sm text-secondary-accessible">
            Optional emergency medical &amp; identity profile protected by
            authorization controls.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Badge tone={passportAuthorized ? 'success' : 'warning'}>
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
      </div>

      {!passport ? (
        <EmptyState
          title="No Emergency Passport Saved"
          description="Voluntarily add your blood group, allergies, emergency contact, and medical notes below."
          icon={<FileHeart className="h-6 w-6" aria-hidden="true" />}
        />
      ) : !passportAuthorized ? (
        <Card
          role="region"
          aria-label="Protected Passport Notice"
          className="border-warning-amber/40 bg-warning-amber-tint/70"
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-start gap-3">
              <Lock
                className="mt-0.5 h-5 w-5 shrink-0 text-warning-amber"
                aria-hidden="true"
              />
              <div>
                <h2 className="text-sm font-semibold text-navy">
                  Sensitive Medical Details Protected
                </h2>
                <p className="mt-0.5 text-xs text-secondary-accessible">
                  Authorize access to view or edit medical information for{' '}
                  <strong>{passport.fullName}</strong>.
                </p>
              </div>
            </div>
            <Button
              variant="primary"
              size="sm"
              onClick={() => {
                setPassportAuthorized(true);
              }}
              leftIcon={<ShieldCheck className="h-4 w-4" aria-hidden="true" />}
            >
              Authorize View
            </Button>
          </div>
        </Card>
      ) : (
        <Card className="space-y-2 border-success-green/30 bg-success-green-tint/40">
          <p className="text-sm font-semibold text-success-green-dark">
            Emergency Passport active for {passport.fullName}
            {passport.bloodGroup ? ` (${passport.bloodGroup})` : ''}.
          </p>
          <div className="grid gap-2 text-xs text-navy sm:grid-cols-2">
            <p>
              Allergies:{' '}
              <strong>{passport.allergies || 'None reported'}</strong>
            </p>
            <p>
              Medical Info:{' '}
              <strong>{passport.medicalInfo || 'None reported'}</strong>
            </p>
            <p>
              Emergency Contact:{' '}
              <strong>
                {passport.emergencyContactName
                  ? `${passport.emergencyContactName} (${passport.emergencyContactPhone})`
                  : 'Not set'}
              </strong>
            </p>
            <p>
              Sharing during SOS:{' '}
              <strong>
                {passport.shareDuringSos
                  ? 'Enabled for accepted responders'
                  : 'Disabled (Private)'}
              </strong>
            </p>
          </div>
        </Card>
      )}

      {!passport || passportAuthorized ? (
        <Card>
          <form onSubmit={handleSubmit} noValidate className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <TextField
                label="Full Name"
                placeholder="e.g. Priya Sharma"
                value={fullName}
                onChange={(event) => {
                  setFullName(event.target.value);
                }}
                error={nameError}
                required
              />
              <SelectField
                label="Blood Group"
                options={BLOOD_GROUP_OPTIONS}
                value={bloodGroup}
                onChange={(event) => {
                  setBloodGroup(event.target.value);
                }}
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <TextField
                label="Emergency Contact Name"
                placeholder="e.g. Meera Sharma"
                value={emergencyContactName}
                onChange={(event) => {
                  setEmergencyContactName(event.target.value);
                }}
              />
              <TextField
                label="Emergency Contact Phone"
                type="tel"
                placeholder="+91 98765 43210"
                value={emergencyContactPhone}
                onChange={(event) => {
                  setEmergencyContactPhone(event.target.value);
                }}
              />
            </div>

            <TextField
              label="Voluntarily Provided Allergies"
              placeholder="e.g. Penicillin, Peanuts"
              value={allergies}
              onChange={(event) => {
                setAllergies(event.target.value);
              }}
            />

            <TextField
              label="Relevant Medical Information"
              placeholder="e.g. Asthma inhaler in front pocket"
              value={medicalInfo}
              onChange={(event) => {
                setMedicalInfo(event.target.value);
              }}
            />

            <SelectField
              label="Preferred Language"
              options={LANGUAGE_OPTIONS}
              value={preferredLanguage}
              onChange={(event) => {
                setPreferredLanguage(event.target.value as LanguageCode);
              }}
            />

            <SwitchField
              label="Share Passport with Accepted Responders During SOS"
              description="When disabled, medical details remain private even during an active emergency."
              checked={shareDuringSos}
              onCheckedChange={setShareDuringSos}
            />

            <div className="flex justify-end pt-2">
              <Button type="submit" variant="primary">
                Save Emergency Passport
              </Button>
            </div>
          </form>
        </Card>
      ) : null}
    </div>
  );
}
