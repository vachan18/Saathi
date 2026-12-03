import { useState, type SyntheticEvent } from 'react';
import { MessageSquare, Send, VolumeX } from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { TextField } from '@/components/ui/FormField';

export interface SilentRescuePanelProps {
  readonly silentMode: boolean;
  readonly onSendNote: (note: string) => void;
}

const QUICK_SILENT_MESSAGES = [
  'I cannot speak right now — send help quietly',
  'I am injured and need medical assistance',
  'Unsafe person nearby — do not call loudly',
  'I am hiding / locked inside',
] as const;

export function SilentRescuePanel({
  silentMode,
  onSendNote,
}: SilentRescuePanelProps) {
  const [customNote, setCustomNote] = useState('');

  const handleSubmit = (event: SyntheticEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!customNote.trim()) {
      return;
    }
    onSendNote(customNote);
    setCustomNote('');
  };

  return (
    <Card
      surface="dark"
      role="region"
      aria-label="Silent Rescue Text Communication"
      className="space-y-4 text-white"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <MessageSquare
            className="h-5 w-5 text-info-blue"
            aria-hidden="true"
          />
          <h2 className="text-base font-semibold">
            Silent Rescue — Text Communication
          </h2>
        </div>
        {silentMode ? (
          <Badge
            tone="info"
            icon={<VolumeX className="h-3.5 w-3.5" aria-hidden="true" />}
          >
            Audio Muted
          </Badge>
        ) : (
          <Badge tone="neutral">Text Check-In Ready</Badge>
        )}
      </div>

      <p className="text-xs text-secondary">
        Communicate with responders and your Trusted Circle without speaking.
        {silentMode
          ? ' Spoken audio feedback is strictly muted.'
          : ' Tap a quick message or type below.'}
      </p>

      <div className="flex flex-wrap gap-2">
        {QUICK_SILENT_MESSAGES.map((msg) => (
          <button
            key={msg}
            type="button"
            onClick={() => {
              onSendNote(msg);
            }}
            className="min-h-11 rounded-[var(--radius-md)] border border-navy-border bg-navy px-3 py-2 text-left text-xs font-medium text-white transition-[background-color,border-color,transform] duration-[var(--motion-duration-fast)] ease-[var(--motion-ease-standard)] hover:border-info-blue hover:bg-navy-elevated active:scale-[0.98]"
          >
            {msg}
          </button>
        ))}
      </div>

      <form
        onSubmit={handleSubmit}
        className="flex flex-col gap-2 sm:flex-row sm:items-end"
      >
        <div className="flex-1">
          <TextField
            label="Custom Text Update"
            surface="dark"
            placeholder="e.g. Floor 2, near stairwell"
            value={customNote}
            onChange={(event) => {
              setCustomNote(event.target.value);
            }}
          />
        </div>
        <Button
          type="submit"
          variant="secondary"
          size="md"
          leftIcon={<Send className="h-4 w-4" aria-hidden="true" />}
        >
          Send Text
        </Button>
      </form>
    </Card>
  );
}
