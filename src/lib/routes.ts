import type { NavRouteItem } from '@/types/navigation';

export const APP_ROUTES = {
  landing: '/',
  hub: '/hub',
  emergency: '/emergency',
  passport: '/passport',
  contacts: '/contacts',
  simulator: '/simulator',
} as const;

export const PRIMARY_NAV_ITEMS: readonly NavRouteItem[] = [
  {
    path: APP_ROUTES.hub,
    label: 'Readiness',
    screenId: 'S-02',
    description: 'Home readiness hub and live pulse status',
  },
  {
    path: APP_ROUTES.passport,
    label: 'Passport',
    screenId: 'S-08',
    description: 'Digital Emergency Passport medical & ID card',
  },
  {
    path: APP_ROUTES.contacts,
    label: 'Circle',
    screenId: 'S-09',
    description: 'Trusted contacts and Inner Orbit setup',
  },
  {
    path: APP_ROUTES.simulator,
    label: 'Simulator',
    screenId: 'S-12',
    description: 'Zero-risk 30-second Rescue Simulator',
  },
] as const;
