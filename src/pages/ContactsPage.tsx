import { useState, type SyntheticEvent } from 'react';
import { CheckCircle2, Trash2, UserPlus, Users } from 'lucide-react';
import { useEmergency } from '@/app/EmergencyContext';
import { EmptyState } from '@/components/feedback/StateViews';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Dialog } from '@/components/ui/Dialog';
import { TextField } from '@/components/ui/FormField';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';

export function ContactsPage() {
  useDocumentTitle('Trusted Circle');
  const {
    contacts,
    addTrustedContact,
    removeTrustedContact,
    toggleContactVerified,
  } = useEmergency();

  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false);
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [relationship, setRelationship] = useState('Family');
  const [nameError, setNameError] = useState<string | undefined>(undefined);
  const [phoneError, setPhoneError] = useState<string | undefined>(undefined);

  const handleAddSubmit = (event: SyntheticEvent<HTMLFormElement>) => {
    event.preventDefault();
    const result = addTrustedContact({ name, phone, relationship });
    if (!result.valid) {
      setNameError(result.errors.name);
      setPhoneError(result.errors.phone);
      return;
    }
    setNameError(undefined);
    setPhoneError(undefined);
    setName('');
    setPhone('');
    setRelationship('Family');
    setIsAddDialogOpen(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-navy">
            Trusted Circle
          </h1>
          <p className="mt-1 text-sm text-secondary-accessible">
            Manage 1–5 prioritized Inner Orbit contacts alerted during an SOS.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Badge tone={contacts.length > 0 ? 'success' : 'neutral'}>
            {String(contacts.length)}{' '}
            {contacts.length === 1 ? 'Contact' : 'Contacts'}
          </Badge>
          <Button
            variant="primary"
            size="sm"
            onClick={() => {
              setIsAddDialogOpen(true);
            }}
            leftIcon={<UserPlus className="h-4 w-4" aria-hidden="true" />}
          >
            Add Contact
          </Button>
        </div>
      </div>

      {contacts.length === 0 ? (
        <EmptyState
          title="No Trusted Contacts Yet"
          description="Add 2–5 family members or close friends who should be alerted first in Orbit 1."
          icon={<Users className="h-6 w-6" aria-hidden="true" />}
          action={
            <Button
              variant="primary"
              onClick={() => {
                setIsAddDialogOpen(true);
              }}
              leftIcon={<UserPlus className="h-4 w-4" aria-hidden="true" />}
            >
              Add Trusted Contact
            </Button>
          }
        />
      ) : (
        <ul aria-label="Trusted contacts list" className="space-y-3">
          {contacts.map((contact) => (
            <li key={contact.id} className="animate-saathi-fade-up">
              <Card
                padding="compact"
                className="flex flex-wrap items-center justify-between gap-3"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold text-secondary-accessible">
                      #{String(contact.priorityOrder)}
                    </span>
                    <h2 className="text-base font-semibold text-navy">
                      {contact.name}
                    </h2>
                    <Badge
                      tone={
                        contact.status === 'verified' ? 'success' : 'neutral'
                      }
                    >
                      {contact.status === 'verified' ? 'Verified' : 'Pending'}
                    </Badge>
                  </div>
                  <p className="mt-1 font-mono text-sm text-secondary-accessible">
                    {contact.phone} • {contact.relationship}
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => {
                      toggleContactVerified(contact.id);
                    }}
                    leftIcon={
                      <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                    }
                  >
                    {contact.status === 'verified'
                      ? 'Mark Pending'
                      : 'Mark Verified'}
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => {
                      removeTrustedContact(contact.id);
                    }}
                    aria-label={`Remove ${contact.name}`}
                    leftIcon={<Trash2 className="h-4 w-4" aria-hidden="true" />}
                  >
                    Remove
                  </Button>
                </div>
              </Card>
            </li>
          ))}
        </ul>
      )}

      <Dialog
        isOpen={isAddDialogOpen}
        onClose={() => {
          setIsAddDialogOpen(false);
        }}
        title="Add Trusted Contact"
        description="Contacts are stored locally on your device and alerted during SOS."
      >
        <form onSubmit={handleAddSubmit} noValidate className="space-y-4">
          <TextField
            label="Contact Name"
            placeholder="e.g. Meera"
            value={name}
            onChange={(event) => {
              setName(event.target.value);
            }}
            error={nameError}
            required
          />
          <TextField
            label="Phone Number"
            type="tel"
            placeholder="+91 98765 43210"
            value={phone}
            onChange={(event) => {
              setPhone(event.target.value);
            }}
            error={phoneError}
            required
          />
          <TextField
            label="Relationship"
            placeholder="Family, Friend, Neighbor"
            value={relationship}
            onChange={(event) => {
              setRelationship(event.target.value);
            }}
          />
          <div className="flex justify-end gap-2">
            <Button
              variant="secondary"
              onClick={() => {
                setIsAddDialogOpen(false);
              }}
            >
              Cancel
            </Button>
            <Button type="submit" variant="primary">
              Save Contact
            </Button>
          </div>
        </form>
      </Dialog>
    </div>
  );
}
