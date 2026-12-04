import type { EmergencyPassport, TrustedContactInput } from '@/types/emergency';

/**
 * Demo persona for the walkthrough (fictional).
 * Lakshmi Rao, 67, retired teacher in Koramangala, Bengaluru. Type 2 diabetic,
 * first-generation smartphone user. Phone numbers use an unassigned test range.
 */
export const DEMO_PASSPORT: EmergencyPassport = {
  fullName: 'Lakshmi Rao',
  bloodGroup: 'B+',
  emergencyContactName: 'Arjun Rao (Son)',
  emergencyContactPhone: '+919000000001',
  allergies: 'Penicillin',
  medicalInfo: 'Type 2 diabetes · High BP · Metformin 500 mg, Amlodipine 5 mg',
  preferredLanguage: 'kn',
  shareDuringSos: true,
  updatedAt: 0,
};

export const DEMO_CONTACTS: readonly TrustedContactInput[] = [
  { name: 'Arjun Rao', phone: '+919000000001', relationship: 'Son' },
  { name: 'Meera Iyer', phone: '+919000000002', relationship: 'Neighbour' },
];
