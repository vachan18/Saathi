import { useContext } from 'react';
import { EmergencyContext } from '@/app/EmergencyContextStore';
import type { EmergencyContextValue } from '@/app/emergencyContextTypes';

export function useEmergency(): EmergencyContextValue {
  const context = useContext(EmergencyContext);
  if (!context) {
    throw new Error('useEmergency must be used within an EmergencyProvider');
  }
  return context;
}
