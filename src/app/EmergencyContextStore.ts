import { createContext } from 'react';
import type { EmergencyContextValue } from '@/app/emergencyContextTypes';

export const EmergencyContext = createContext<EmergencyContextValue | null>(
  null
);
