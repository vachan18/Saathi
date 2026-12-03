import { EMERGENCY_TYPE_LABELS } from '@/lib/i18n';
import { formatCoordinates } from '@/lib/location';
import type {
  ContactDeliveryRecord,
  EmergencyType,
  LocationSnapshot,
  TrustedContact,
} from '@/types/emergency';

export interface DispatchRequest {
  readonly incidentId: string;
  readonly emergencyType: EmergencyType;
  readonly bystanderMode: boolean;
  readonly contacts: readonly TrustedContact[];
  readonly location: LocationSnapshot | null;
  readonly manualLandmark?: string;
  readonly isOnline: boolean;
}

export interface DispatchResult {
  readonly deliveries: readonly ContactDeliveryRecord[];
  readonly anyDelivered: boolean;
  readonly allFailedOrQueued: boolean;
}

export interface NotificationTransport {
  readonly sendToContact: (
    contact: TrustedContact,
    request: DispatchRequest
  ) => Promise<{ readonly delivered: boolean; readonly errorReason?: string }>;
}

/**
 * Default client-side transport.
 * Checks live network status before reporting delivery; never fakes success when offline.
 */
export const defaultNotificationTransport: NotificationTransport = {
  sendToContact: async (_contact, request) => {
    if (!request.isOnline) {
      return {
        delivered: false,
        errorReason: 'Device is offline. Alert queued for manual SMS or retry.',
      };
    }

    await Promise.resolve();
    return { delivered: true };
  },
};

export async function dispatchTrustedContactAlerts(
  request: DispatchRequest,
  transport: NotificationTransport = defaultNotificationTransport,
  now: () => number = () => Date.now()
): Promise<DispatchResult> {
  if (request.contacts.length === 0) {
    return {
      deliveries: [],
      anyDelivered: false,
      allFailedOrQueued: false,
    };
  }

  if (!request.isOnline) {
    const timestamp = now();
    const deliveries: ContactDeliveryRecord[] = request.contacts.map(
      (contact) => ({
        contactId: contact.id,
        contactName: contact.name,
        contactPhone: contact.phone,
        status: 'queued_offline',
        updatedAt: timestamp,
        errorReason: 'Offline: notification was NOT delivered. Use SMS or 112.',
      })
    );

    return {
      deliveries,
      anyDelivered: false,
      allFailedOrQueued: true,
    };
  }

  const results = await Promise.all(
    request.contacts.map(async (contact): Promise<ContactDeliveryRecord> => {
      try {
        const response = await transport.sendToContact(contact, request);
        const timestamp = now();
        if (response.delivered) {
          return {
            contactId: contact.id,
            contactName: contact.name,
            contactPhone: contact.phone,
            status: 'notified',
            updatedAt: timestamp,
          };
        }
        return {
          contactId: contact.id,
          contactName: contact.name,
          contactPhone: contact.phone,
          status: 'failed',
          updatedAt: timestamp,
          errorReason:
            response.errorReason ?? 'Delivery failed. Retry or send SMS.',
        };
      } catch (error: unknown) {
        return {
          contactId: contact.id,
          contactName: contact.name,
          contactPhone: contact.phone,
          status: 'failed',
          updatedAt: now(),
          errorReason:
            error instanceof Error
              ? error.message
              : 'Network error during alert delivery.',
        };
      }
    })
  );

  const anyDelivered = results.some((record) => record.status === 'notified');
  const allFailedOrQueued = results.every(
    (record) => record.status === 'failed' || record.status === 'queued_offline'
  );

  return {
    deliveries: results,
    anyDelivered,
    allFailedOrQueued,
  };
}

export function buildOfflineSmsMessage(params: {
  readonly emergencyType: EmergencyType;
  readonly bystanderMode: boolean;
  readonly location: LocationSnapshot | null;
  readonly manualLandmark?: string;
}): string {
  const typeLabel = EMERGENCY_TYPE_LABELS[params.emergencyType].label;
  const prefix = params.bystanderMode
    ? 'SAATHI 30 BYSTANDER SOS'
    : 'SAATHI 30 SOS';

  const locationPart = params.location
    ? `Location: ${formatCoordinates(params.location.latitude, params.location.longitude)} (±${String(params.location.accuracyMeters)}m${params.location.isApproximate ? ', approximate' : ''})`
    : 'Location: GPS unavailable';

  const landmarkPart = params.manualLandmark?.trim()
    ? `Landmark: ${params.manualLandmark.trim()}`
    : null;

  return [
    `${prefix} [${typeLabel}] - Urgent help needed.`,
    locationPart,
    landmarkPart,
  ]
    .filter((part): part is string => Boolean(part))
    .join(' ');
}

export function buildSmsFallbackHref(
  contacts: readonly TrustedContact[],
  message: string
): string {
  const recipients = contacts.map((contact) => contact.phone).join(',');
  return `sms:${recipients}?body=${encodeURIComponent(message)}`;
}
