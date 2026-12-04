import type { LanguageCode } from '@/types/emergency';
import type { VoiceLanguageTarget } from '@/lib/adapters/voiceAdapter';

/**
 * Stress-path copy. Every string here appears on a screen a panicking person
 * may read, so they are short, verb-first and free of system jargon.
 */
const EN = {
  greeting: 'Hello',
  sosLabel: 'SOS',
  sosHint: 'Tap once for help',
  voiceHint: 'Or just say “Help”',
  listening: 'Listening…',
  helpingTitle: 'Helping someone else?',
  helpingSub: 'Get an ambulance to a stranger',
  countdownTitle: 'Sending SOS',
  cancel: 'Cancel',
  sendNow: 'Send now',
  activeTitle: 'Help is on the way',
  safe: 'I’m safe',
  holdSafe: 'Hold to confirm you’re safe',
  call112: 'Call 112',
  locationShared: 'Live location shared',
  familyAlerted: 'Family alerted',
  responderAccepted: 'Responder accepted',
  helpSecured: 'Help secured in',
  offlineTitle: 'No internet — SMS sent',
  calm: 'Breathe with me',
  tabHome: 'Home',
  tabNearby: 'Nearby',
  tabCircle: 'Circle',
  tabMedical: 'Medical',
  tabSafety: 'Safety',
  ttsOnTheWay:
    'Help is on the way. Stay where you are if it is safe. Your family can see your location.',
  ttsSafe: 'You are marked safe. Your family has been told.',
} as const;

export type CopyKey = keyof typeof EN;
type CopyTable = Partial<Record<CopyKey, string>>;

const HI: CopyTable = {
  tabSafety: 'सुरक्षा',
  greeting: 'नमस्ते',
  sosHint: 'मदद के लिए एक बार दबाएँ',
  voiceHint: 'या बोलें “बचाओ”',
  listening: 'सुन रहे हैं…',
  helpingTitle: 'किसी और की मदद कर रहे हैं?',
  helpingSub: 'अजनबी के लिए एम्बुलेंस बुलाएँ',
  countdownTitle: 'SOS भेजा जा रहा है',
  cancel: 'रद्द करें',
  sendNow: 'अभी भेजें',
  activeTitle: 'मदद आ रही है',
  safe: 'मैं सुरक्षित हूँ',
  holdSafe: 'दबाकर रखें — मैं सुरक्षित हूँ',
  call112: '112 पर कॉल करें',
  locationShared: 'लाइव लोकेशन साझा',
  familyAlerted: 'परिवार को सूचना दी गई',
  responderAccepted: 'मददगार ने स्वीकार किया',
  helpSecured: 'मदद पक्की हुई',
  offlineTitle: 'इंटरनेट नहीं — SMS भेजा गया',
  calm: 'मेरे साथ साँस लें',
  tabHome: 'होम',
  tabNearby: 'आस-पास',
  tabCircle: 'अपने लोग',
  tabMedical: 'मेडिकल',
  ttsOnTheWay:
    'मदद आ रही है। सुरक्षित हो तो जहाँ हैं वहीं रहें। आपके परिवार को आपकी लोकेशन मिल गई है।',
  ttsSafe: 'आप सुरक्षित चिह्नित हैं। परिवार को बता दिया गया है।',
};

const KN: CopyTable = {
  tabSafety: 'ಸುರಕ್ಷತೆ',
  greeting: 'ನಮಸ್ಕಾರ',
  sosHint: 'ಸಹಾಯಕ್ಕಾಗಿ ಒಮ್ಮೆ ಒತ್ತಿ',
  voiceHint: 'ಅಥವಾ “ಸಹಾಯ” ಎಂದು ಹೇಳಿ',
  listening: 'ಕೇಳಿಸಿಕೊಳ್ಳುತ್ತಿದೆ…',
  helpingTitle: 'ಬೇರೆಯವರಿಗೆ ಸಹಾಯ ಮಾಡುತ್ತಿದ್ದೀರಾ?',
  helpingSub: 'ಅಪರಿಚಿತರಿಗೆ ಆಂಬ್ಯುಲೆನ್ಸ್ ಕರೆಸಿ',
  countdownTitle: 'SOS ಕಳುಹಿಸಲಾಗುತ್ತಿದೆ',
  cancel: 'ರದ್ದುಮಾಡಿ',
  sendNow: 'ಈಗಲೇ ಕಳುಹಿಸಿ',
  activeTitle: 'ಸಹಾಯ ಬರುತ್ತಿದೆ',
  safe: 'ನಾನು ಸುರಕ್ಷಿತ',
  holdSafe: 'ಒತ್ತಿ ಹಿಡಿಯಿರಿ — ನಾನು ಸುರಕ್ಷಿತ',
  call112: '112 ಗೆ ಕರೆ ಮಾಡಿ',
  locationShared: 'ಲೈವ್ ಸ್ಥಳ ಹಂಚಲಾಗಿದೆ',
  familyAlerted: 'ಕುಟುಂಬಕ್ಕೆ ತಿಳಿಸಲಾಗಿದೆ',
  responderAccepted: 'ಸಹಾಯಕರು ಒಪ್ಪಿಕೊಂಡಿದ್ದಾರೆ',
  helpSecured: 'ಸಹಾಯ ಖಚಿತ',
  offlineTitle: 'ಇಂಟರ್ನೆಟ್ ಇಲ್ಲ — SMS ಕಳುಹಿಸಲಾಗಿದೆ',
  calm: 'ನನ್ನೊಂದಿಗೆ ಉಸಿರಾಡಿ',
  tabHome: 'ಮುಖಪುಟ',
  tabNearby: 'ಹತ್ತಿರ',
  tabCircle: 'ನನ್ನವರು',
  tabMedical: 'ವೈದ್ಯಕೀಯ',
  ttsOnTheWay:
    'ಸಹಾಯ ಬರುತ್ತಿದೆ. ಸುರಕ್ಷಿತವಾಗಿದ್ದರೆ ನೀವು ಇರುವಲ್ಲೇ ಇರಿ. ನಿಮ್ಮ ಕುಟುಂಬಕ್ಕೆ ನಿಮ್ಮ ಸ್ಥಳ ತಿಳಿದಿದೆ.',
  ttsSafe: 'ನೀವು ಸುರಕ್ಷಿತ ಎಂದು ಗುರುತಿಸಲಾಗಿದೆ. ಕುಟುಂಬಕ್ಕೆ ತಿಳಿಸಲಾಗಿದೆ.',
};

const TA: CopyTable = {
  tabMedical: 'உடல்நலம்',
  tabCircle: 'வட்டம்',
  tabNearby: 'அருகில்',
  tabHome: 'முகப்பு',
  tabSafety: 'பாதுகாப்பு',
  greeting: 'வணக்கம்',
  sosHint: 'உதவிக்கு ஒருமுறை அழுத்தவும்',
  cancel: 'ரத்து செய்',
  sendNow: 'உடனே அனுப்பு',
  activeTitle: 'உதவி வந்துகொண்டிருக்கிறது',
  safe: 'நான் பாதுகாப்பாக உள்ளேன்',
  call112: '112 அழைக்கவும்',
};

const BN: CopyTable = {
  tabMedical: 'মেডিকেল',
  tabCircle: 'আমার লোক',
  tabNearby: 'কাছাকাছি',
  tabHome: 'হোম',
  tabSafety: 'নিরাপত্তা',
  greeting: 'নমস্কার',
  sosHint: 'সাহায্যের জন্য একবার চাপুন',
  cancel: 'বাতিল',
  sendNow: 'এখনই পাঠান',
  activeTitle: 'সাহায্য আসছে',
  safe: 'আমি নিরাপদ',
  call112: '112-এ কল করুন',
};

const MR: CopyTable = {
  tabMedical: 'वैद्यकीय',
  tabCircle: 'माझे लोक',
  tabNearby: 'जवळपास',
  tabHome: 'होम',
  tabSafety: 'सुरक्षा',
  greeting: 'नमस्कार',
  sosHint: 'मदतीसाठी एकदा दाबा',
  cancel: 'रद्द करा',
  sendNow: 'आताच पाठवा',
  activeTitle: 'मदत येत आहे',
  safe: 'मी सुरक्षित आहे',
  call112: '112 ला कॉल करा',
};

const TABLES: Record<LanguageCode, CopyTable> = {
  en: EN,
  hi: HI,
  kn: KN,
  ta: TA,
  bn: BN,
  mr: MR,
};

export function translate(language: LanguageCode, key: CopyKey): string {
  return TABLES[language][key] ?? EN[key];
}

export function speechTargetFor(language: LanguageCode): VoiceLanguageTarget {
  if (language === 'hi' || language === 'mr') {
    return 'hi-IN';
  }
  if (language === 'kn') {
    return 'kn-IN';
  }
  return 'en-IN';
}
