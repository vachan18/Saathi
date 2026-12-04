import type { EmergencyType, TrustedContactInput } from '@/types/emergency';

export interface ValidationErrors {
  readonly name?: string;
  readonly phone?: string;
  readonly relationship?: string;
}

export type ContactValidationResult =
  | {
      readonly valid: true;
      readonly value: TrustedContactInput;
    }
  | {
      readonly valid: false;
      readonly errors: ValidationErrors;
    };

const VALID_EMERGENCY_TYPES: readonly EmergencyType[] = [
  'medical',
  'safety',
  'accident',
  'fire',
  'natural_disaster',
  'other',
];

function stripControlCharacters(value: string): string {
  return Array.from(value)
    .filter((char) => {
      const code = char.charCodeAt(0);
      return code >= 32 && code !== 127;
    })
    .join('');
}

export function sanitizePlainText(value: string, maxLength = 140): string {
  return stripControlCharacters(value).trim().slice(0, maxLength);
}

export function sanitizeTypingText(value: string, maxLength = 140): string {
  return stripControlCharacters(value).slice(0, maxLength);
}

export function normalizePhoneNumber(rawPhone: string): string {
  const trimmed = rawPhone.trim();
  const hasLeadingPlus = trimmed.startsWith('+');
  const digitsOnly = trimmed.replace(/\D/g, '');
  return hasLeadingPlus ? `+${digitsOnly}` : digitsOnly;
}

export function validateTrustedContactInput(
  input: TrustedContactInput
): ContactValidationResult {
  const name = sanitizePlainText(input.name, 60);
  const relationship = sanitizePlainText(input.relationship, 40) || 'Family';
  const normalizedPhone = normalizePhoneNumber(input.phone);
  const digitsOnly = normalizedPhone.replace(/\D/g, '');

  const errors: {
    name?: string;
    phone?: string;
  } = {};

  if (name.length < 2) {
    errors.name = 'Enter a contact name (at least 2 characters).';
  }

  if (digitsOnly.length < 7 || digitsOnly.length > 15) {
    errors.phone =
      'Enter a valid phone number (7–15 digits, with optional country code).';
  }

  if (errors.name || errors.phone) {
    return {
      valid: false,
      errors,
    };
  }

  return {
    valid: true,
    value: {
      name,
      phone: normalizedPhone,
      relationship,
    },
  };
}

export function isValidEmergencyType(value: string): value is EmergencyType {
  return VALID_EMERGENCY_TYPES.includes(value as EmergencyType);
}

/** Display format for Indian mobiles: +91 90000 00001 (others unchanged). */
export function formatPhoneForDisplay(phone: string): string {
  const m = /^\+91(\d{5})(\d{5})$/.exec(phone);
  return m ? `+91 ${m[1] ?? ''} ${m[2] ?? ''}` : phone;
}
