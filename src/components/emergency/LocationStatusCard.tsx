import {
  AlertTriangle,
  Clock,
  LocateFixed,
  MapPin,
  MapPinOff,
  RefreshCw,
} from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { TextField } from '@/components/ui/FormField';
import { formatCoordinates, formatRelativeTimestamp } from '@/lib/location';
import type { LocationState } from '@/types/emergency';

export interface LocationStatusCardProps {
  readonly locationState: LocationState;
  readonly onRefreshLocation: () => void;
  readonly onManualLandmarkChange: (value: string) => void;
  readonly surface?: 'light' | 'dark';
}

export function LocationStatusCard({
  locationState,
  onRefreshLocation,
  onManualLandmarkChange,
  surface = 'light',
}: LocationStatusCardProps) {
  const {
    permission,
    snapshot,
    manualLandmark,
    isCapturing,
    errorCode,
    errorMessage,
  } = locationState;

  const isDark = surface === 'dark';

  const renderConfidenceBadge = () => {
    if (isCapturing && !snapshot) {
      return (
        <Badge
          tone="info"
          icon={
            <RefreshCw
              className="h-3.5 w-3.5 animate-spin"
              aria-hidden="true"
            />
          }
        >
          Acquiring GPS…
        </Badge>
      );
    }

    if (!snapshot) {
      if (permission === 'denied') {
        return (
          <Badge
            tone="emergency"
            icon={<MapPinOff className="h-3.5 w-3.5" aria-hidden="true" />}
          >
            Permission Denied
          </Badge>
        );
      }
      if (errorCode === 'position_unavailable' || errorCode === 'timeout') {
        return (
          <Badge
            tone="warning"
            icon={<MapPinOff className="h-3.5 w-3.5" aria-hidden="true" />}
          >
            GPS Unavailable
          </Badge>
        );
      }
      return (
        <Badge
          tone="neutral"
          icon={<MapPin className="h-3.5 w-3.5" aria-hidden="true" />}
        >
          Location Pending
        </Badge>
      );
    }

    if (snapshot.isStale) {
      return (
        <Badge
          tone="warning"
          icon={<Clock className="h-3.5 w-3.5" aria-hidden="true" />}
        >
          Stale Location • ±{String(snapshot.accuracyMeters)}m
        </Badge>
      );
    }

    if (snapshot.confidence === 'high') {
      return (
        <Badge
          tone="success"
          icon={<LocateFixed className="h-3.5 w-3.5" aria-hidden="true" />}
        >
          High GPS • ±{String(snapshot.accuracyMeters)}m
        </Badge>
      );
    }

    if (snapshot.confidence === 'medium') {
      return (
        <Badge
          tone="warning"
          icon={<MapPin className="h-3.5 w-3.5" aria-hidden="true" />}
        >
          Medium GPS • ±{String(snapshot.accuracyMeters)}m
        </Badge>
      );
    }

    return (
      <Badge
        tone="emergency"
        icon={<AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />}
      >
        Approximate • ±{String(snapshot.accuracyMeters)}m
      </Badge>
    );
  };

  return (
    <Card
      surface={surface}
      aria-label="Location status"
      className={isDark ? 'text-white' : undefined}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <MapPin
            className={
              isDark ? 'h-5 w-5 text-emergency-red' : 'h-5 w-5 text-navy'
            }
            aria-hidden="true"
          />
          <h2
            className={
              isDark
                ? 'text-base font-semibold text-white'
                : 'text-base font-semibold text-navy'
            }
          >
            Location Capture
          </h2>
        </div>
        <div aria-live="polite">{renderConfidenceBadge()}</div>
      </div>

      {snapshot ? (
        <div
          className={
            isDark
              ? 'animate-saathi-fade-up mt-4 space-y-2 rounded-[var(--radius-md)] border border-navy-border bg-navy p-3.5 text-sm transition-colors duration-[var(--motion-duration-fast)] ease-[var(--motion-ease-standard)]'
              : 'animate-saathi-fade-up mt-4 space-y-2 rounded-[var(--radius-md)] border border-border-light bg-background p-3.5 text-sm transition-colors duration-[var(--motion-duration-fast)] ease-[var(--motion-ease-standard)]'
          }
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span
              className={
                isDark ? 'text-secondary' : 'text-secondary-accessible'
              }
            >
              Coordinates
            </span>
            <span className="font-mono font-semibold tabular-nums">
              {formatCoordinates(snapshot.latitude, snapshot.longitude)}
            </span>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span
              className={
                isDark ? 'text-secondary' : 'text-secondary-accessible'
              }
            >
              GPS Accuracy
            </span>
            <span className="font-mono tabular-nums">
              ±{String(snapshot.accuracyMeters)} meters
            </span>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span
              className={
                isDark ? 'text-secondary' : 'text-secondary-accessible'
              }
            >
              Last Updated
            </span>
            <span className="font-mono text-xs tabular-nums">
              {formatRelativeTimestamp(snapshot.timestamp)} (
              {new Date(snapshot.timestamp).toLocaleTimeString([], {
                hour: '2-digit',
                minute: '2-digit',
                second: '2-digit',
              })}
              )
            </span>
          </div>

          {snapshot.isApproximate || snapshot.isStale ? (
            <p
              role="status"
              className={
                isDark
                  ? 'mt-2 rounded-[var(--radius-sm)] bg-warning-amber/15 px-3 py-2 text-xs text-amber-200'
                  : 'mt-2 rounded-[var(--radius-sm)] bg-warning-amber-tint px-3 py-2 text-xs font-medium text-warning-amber'
              }
            >
              {snapshot.isStale
                ? 'Stale location: last fix is over 60 seconds old. Refresh GPS or add a landmark.'
                : 'Approximate location indicator: accuracy is wider than 50 meters.'}
            </p>
          ) : null}
        </div>
      ) : (
        <div
          role={errorMessage ? 'alert' : 'status'}
          className={
            isDark
              ? 'animate-saathi-fade-up mt-4 rounded-[var(--radius-md)] border border-navy-border bg-navy p-3.5 text-sm text-white/90 transition-colors duration-[var(--motion-duration-fast)] ease-[var(--motion-ease-standard)]'
              : 'animate-saathi-fade-up mt-4 rounded-[var(--radius-md)] border border-border-light bg-background p-3.5 text-sm text-navy transition-colors duration-[var(--motion-duration-fast)] ease-[var(--motion-ease-standard)]'
          }
        >
          <p className="font-medium">
            {permission === 'denied'
              ? 'Location permission denied'
              : errorCode === 'position_unavailable' || errorCode === 'timeout'
                ? 'GPS unavailable'
                : 'No GPS fix captured yet'}
          </p>
          <p
            className={
              isDark
                ? 'mt-1 text-xs text-secondary'
                : 'mt-1 text-xs text-secondary-accessible'
            }
          >
            {errorMessage ??
              'Capture your GPS location so responders can find you quickly. SOS still works without GPS.'}
          </p>
        </div>
      )}

      <div className="mt-4 flex flex-wrap items-center gap-2">
        <Button
          variant={isDark ? 'secondary' : 'primary'}
          size="sm"
          isLoading={isCapturing}
          onClick={onRefreshLocation}
          leftIcon={<RefreshCw className="h-4 w-4" aria-hidden="true" />}
        >
          {snapshot ? 'Refresh GPS' : 'Capture GPS Location'}
        </Button>
      </div>

      <div className="mt-4">
        <TextField
          label="Nearby Landmark (Fallback)"
          surface={surface}
          placeholder="e.g. Near Metro Gate 2, opposite City Hospital"
          value={manualLandmark}
          onChange={(event) => {
            onManualLandmarkChange(event.target.value);
          }}
          hint="Always included in your emergency details if GPS is unavailable or approximate."
        />
      </div>
    </Card>
  );
}
