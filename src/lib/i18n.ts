import type { EmergencyType, LanguageCode } from '@/types/emergency';

export interface LanguageOption {
  readonly code: LanguageCode;
  readonly nativeName: string;
  readonly englishName: string;
}

export const SUPPORTED_LANGUAGES: readonly LanguageOption[] = [
  { code: 'en', nativeName: 'English', englishName: 'English' },
  { code: 'hi', nativeName: 'हिन्दी', englishName: 'Hindi' },
  { code: 'kn', nativeName: 'ಕನ್ನಡ', englishName: 'Kannada' },
  { code: 'ta', nativeName: 'தமிழ்', englishName: 'Tamil' },
  { code: 'bn', nativeName: 'বাংলা', englishName: 'Bengali' },
  { code: 'mr', nativeName: 'मराठी', englishName: 'Marathi' },
] as const;

export const EMERGENCY_TYPE_LABELS: Record<
  EmergencyType,
  { readonly label: string; readonly description: string }
> = {
  medical: {
    label: 'Medical',
    description: 'Sudden illness, injury, or breathing emergency',
  },
  safety: {
    label: 'Personal Safety',
    description: 'Threat, harassment, or unsafe situation',
  },
  accident: {
    label: 'Road Accident',
    description: 'Vehicle collision or roadside trauma',
  },
  fire: {
    label: 'Fire / Hazard',
    description: 'Fire, gas leak, or structural hazard',
  },
  natural_disaster: {
    label: 'Disaster',
    description: 'Flood, earthquake, or severe weather',
  },
  other: {
    label: 'Other Emergency',
    description: 'Urgent help needed immediately',
  },
};

export interface LocalizedStrings {
  readonly tagline: string;
  readonly welcomeTitle: string;
  readonly sosButtonLabel: string;
  readonly normalStateBadge: string;
  readonly bystanderLabel: string;
  readonly cancelSosLabel: string;
  readonly sendNowLabel: string;
  readonly safeConfirmLabel: string;
}

const COPY_BY_LANGUAGE: Record<LanguageCode, LocalizedStrings> = {
  en: {
    tagline: 'Your emergency. One action. A network of help.',
    welcomeTitle: 'Welcome to SAATHI 30',
    sosButtonLabel: 'TRIGGER SOS',
    normalStateBadge: 'System Ready • Normal Operating State',
    bystanderLabel: 'Bystander Mode',
    cancelSosLabel: 'Cancel SOS (Accidental Tap)',
    sendNowLabel: 'Send Alert Now',
    safeConfirmLabel: 'Hold 2s: I Am Safe',
  },
  hi: {
    tagline: 'आपकी आपात स्थिति। एक कदम। मदद का नेटवर्क।',
    welcomeTitle: 'SAATHI 30 में आपका स्वागत है',
    sosButtonLabel: 'SOS अलर्ट भेजें',
    normalStateBadge: 'सिस्टम तैयार • सामान्य स्थिति',
    bystanderLabel: 'बायस्टैंडर मोड (दूसरों की मदद)',
    cancelSosLabel: 'SOS रद्द करें (गलती से दबा)',
    sendNowLabel: 'अभी अलर्ट भेजें',
    safeConfirmLabel: '2 सेकंड दबाएं: मैं सुरक्षित हूँ',
  },
  kn: {
    tagline: 'ನಿಮ್ಮ ತುರ್ತು ಪರಿಸ್ಥಿತಿ. ಒಂದು ಕ್ರಮ. ಸಹಾಯದ ಜಾಲ.',
    welcomeTitle: 'SAATHI 30 ಗೆ ಸುಸ್ವಾಗತ',
    sosButtonLabel: 'SOS ಕಳುಹಿಸಿ',
    normalStateBadge: 'ಸಿಸ್ಟಮ್ ಸಿದ್ಧವಾಗಿದೆ • ಸಾಮಾನ್ಯ ಸ್ಥಿತಿ',
    bystanderLabel: 'ಬೈಸ್ಟ್ಯಾಂಡರ್ ಮೋಡ್',
    cancelSosLabel: 'SOS ರದ್ದುಮಾಡಿ',
    sendNowLabel: 'ಈಗಲೇ ಕಳುಹಿಸಿ',
    safeConfirmLabel: '2 ಸೆಕೆಂಡ್ ಒತ್ತಿ ಹಿಡಿಯಿರಿ: ನಾನು ಸುರಕ್ಷಿತವಾಗಿದ್ದೇನೆ',
  },
  ta: {
    tagline: 'உங்கள் அவசரம். ஒரு செயல். உதவியின் வலைப்பின்னல்.',
    welcomeTitle: 'SAATHI 30-க்கு வரவேற்கிறோம்',
    sosButtonLabel: 'SOS உதவி அனுப்பு',
    normalStateBadge: 'அமைப்பு தயார் • சாதாரண நிலை',
    bystanderLabel: 'பார்வையாளர் நிலை',
    cancelSosLabel: 'SOS ரத்து செய்',
    sendNowLabel: 'உடனே அனுப்பு',
    safeConfirmLabel: '2 வினாடி அழுத்தவும்: நான் பாதுகாப்பாக உள்ளேன்',
  },
  bn: {
    tagline: 'আপনার জরুরি অবস্থা। একটি পদক্ষেপ। সাহায্যের নেটওয়ার্ক।',
    welcomeTitle: 'SAATHI 30-এ স্বাগতম',
    sosButtonLabel: 'SOS পাঠান',
    normalStateBadge: 'সিস্টেম প্রস্তুত • স্বাভাবিক অবস্থা',
    bystanderLabel: 'বাইস্ট্যান্ডার মোড',
    cancelSosLabel: 'SOS বাতিল করুন',
    sendNowLabel: 'এখনই পাঠান',
    safeConfirmLabel: '২ সেকেন্ড ধরে রাখুন: আমি নিরাপদ',
  },
  mr: {
    tagline: 'तुमची आणीबाणी. एक कृती. मदतीचे जाळे.',
    welcomeTitle: 'SAATHI 30 मध्ये स्वागत आहे',
    sosButtonLabel: 'SOS पाठवा',
    normalStateBadge: 'सिस्टम तयार • सामान्य स्थिती',
    bystanderLabel: 'बायस्टँडर मोड',
    cancelSosLabel: 'SOS रद्द करा',
    sendNowLabel: 'आताच पाठवा',
    safeConfirmLabel: '२ सेकंद दाबून ठेवा: मी सुरक्षित आहे',
  },
};

export function getLocalizedStrings(language: LanguageCode): LocalizedStrings {
  return COPY_BY_LANGUAGE[language];
}
