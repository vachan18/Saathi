import { useState } from 'react';
import { UserPlus, Users } from 'lucide-react';
import { EmptyState, LoadingState } from '@/components/feedback/StateViews';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Dialog } from '@/components/ui/Dialog';
import { TextField } from '@/components/ui/FormField';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';

export function ContactsPage() {
  useDocumentTitle('Trusted Circle');
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false);
  const [showLoadingDemo, setShowLoadingDemo] = useState(false);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-navy">
            Trusted Circle
          </h1>
          <p className="mt-1 text-sm text-secondary-accessible">
            Screen S-09 shell — Inner Orbit contact management foundation.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Badge tone="neutral">0 Contacts</Badge>
          <Button
            variant="secondary"
            size="sm"
            onClick={() => {
              setShowLoadingDemo((prev) => !prev);
            }}
          >
            {showLoadingDemo ? 'Show Empty State' : 'Preview Loading'}
          </Button>
        </div>
      </div>

      {showLoadingDemo ? (
        <LoadingState
          label="Syncing Trusted Circle…"
          description="Demonstrates the accessible loading-state component."
        />
      ) : (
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
              Add Contact (Shell)
            </Button>
          }
        />
      )}

      <Dialog
        isOpen={isAddDialogOpen}
        onClose={() => {
          setIsAddDialogOpen(false);
        }}
        title="Add Trusted Contact"
        description="Contact persistence will be implemented in Phase 02."
      >
        <div className="space-y-4">
          <TextField label="Contact Name" placeholder="e.g. Meera" />
          <TextField
            label="Phone Number"
            type="tel"
            placeholder="+91 98XXX XXXXX"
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
            <Button
              variant="primary"
              onClick={() => {
                setIsAddDialogOpen(false);
              }}
            >
              Done
            </Button>
          </div>
        </div>
      </Dialog>
    </div>
  );
}
