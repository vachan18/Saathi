import { useState, type SyntheticEvent } from 'react';
import { FileHeart } from 'lucide-react';
import { EmptyState } from '@/components/feedback/StateViews';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { SelectField, TextField } from '@/components/ui/FormField';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';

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

export function PassportPage() {
  useDocumentTitle('Digital Emergency Passport');
  const [fullName, setFullName] = useState('');
  const [bloodGroup, setBloodGroup] = useState('');
  const [nameError, setNameError] = useState<string | undefined>(undefined);
  const [savedPreview, setSavedPreview] = useState(false);

  const handleSubmit = (event: SyntheticEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!fullName.trim()) {
      setNameError('Full name is required for responder identification.');
      setSavedPreview(false);
      return;
    }
    setNameError(undefined);
    setSavedPreview(true);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-navy">
            Digital Emergency Passport
          </h1>
          <p className="mt-1 text-sm text-secondary-accessible">
            Screen S-08 shell — Accessible medical &amp; identity form
            primitives.
          </p>
        </div>
        <Badge tone="info">Phase 01 Form Shell</Badge>
      </div>

      {!savedPreview ? (
        <EmptyState
          title="No Passport Preview Saved"
          description="Fill out the shell form below to test accessible validation and preview states."
          icon={<FileHeart className="h-6 w-6" aria-hidden="true" />}
        />
      ) : (
        <Card className="border-success-green/30 bg-success-green-tint/40">
          <p className="text-sm font-semibold text-success-green-dark">
            Passport shell validated for {fullName}
            {bloodGroup ? ` (${bloodGroup})` : ''}.
          </p>
        </Card>
      )}

      <Card>
        <form onSubmit={handleSubmit} noValidate className="space-y-4">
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
            hint="Shared read-only with accepted responders during active SOS."
          />

          <div className="flex justify-end pt-2">
            <Button type="submit" variant="primary">
              Validate Passport Shell
            </Button>
          </div>
        </form>
      </Card>
    </div>
  );
}
