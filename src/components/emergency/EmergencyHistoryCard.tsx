import { CheckCircle2, History } from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { Card } from '@/components/ui/Card';
import { EMERGENCY_TYPE_LABELS } from '@/lib/i18n';
import type { EmergencyHistoryRecord } from '@/types/emergency';

export interface EmergencyHistoryCardProps {
  readonly history: readonly EmergencyHistoryRecord[];
}

export function EmergencyHistoryCard({ history }: EmergencyHistoryCardProps) {
  return (
    <Card role="region" aria-label="Emergency History" className="space-y-3">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <History className="h-5 w-5 text-navy" aria-hidden="true" />
          <h2 className="text-base font-semibold text-navy">
            Emergency History
          </h2>
        </div>
        <Badge tone="neutral">{String(history.length)} Recorded</Badge>
      </div>

      {history.length === 0 ? (
        <p className="text-sm text-secondary-accessible">
          No previous emergency sessions recorded on this device yet.
        </p>
      ) : (
        <ul className="divide-y divide-border-light rounded-[var(--radius-md)] border border-border-light">
          {history.map((item) => (
            <li
              key={item.id}
              className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-3 text-sm"
            >
              <div>
                <p className="font-semibold text-navy">
                  {EMERGENCY_TYPE_LABELS[item.emergencyType].label} • {item.id}
                </p>
                <p className="text-xs text-secondary-accessible">
                  Triggered:{' '}
                  {new Date(item.triggeredAt).toLocaleString([], {
                    dateStyle: 'short',
                    timeStyle: 'short',
                  })}{' '}
                  • Resolved:{' '}
                  {new Date(item.resolvedAt).toLocaleTimeString([], {
                    hour: '2-digit',
                    minute: '2-digit',
                  })}
                </p>
                <p className="mt-0.5 text-xs text-secondary-accessible">
                  {item.resolutionSummary}
                </p>
              </div>
              <Badge
                tone="success"
                icon={
                  <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                }
              >
                Resolved Safe
              </Badge>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}
