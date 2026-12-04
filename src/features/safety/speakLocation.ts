import type { PlaceWithDistance } from '@/lib/geo/places';
import type { LatLng } from '@/lib/geo/geoMath';
import { formatDistance } from '@/lib/geo/geoMath';
import { pickBestVoice } from '@/lib/voice/voiceGuide';

/**
 * Callers under stress can't read out coordinates. This builds a landmark
 * description a 112 operator can act on, and reads it aloud.
 */
export function describeLocation(
  address: string | null,
  origin: LatLng | null,
  places: readonly PlaceWithDistance[]
): string {
  const landmark = places.find((p) => p.distanceMeters < 600);
  const parts = [
    address ? `I am at ${address}, Bengaluru.` : 'I am in Bengaluru.',
    landmark
      ? `Near ${landmark.name}, about ${formatDistance(landmark.distanceMeters).replace(' m', ' metres').replace(' km', ' kilometres')} away.`
      : null,
    origin
      ? `GPS ${origin.lat.toFixed(4)} north, ${origin.lng.toFixed(4)} east.`
      : null,
  ];
  return parts.filter((p): p is string => Boolean(p)).join(' ');
}

export function speakText(text: string): boolean {
  if (typeof window === 'undefined' || !('speechSynthesis' in window))
    return false;
  const u = new SpeechSynthesisUtterance(text);
  u.lang = 'en-IN';
  u.rate = 0.85;
  const v = pickBestVoice(window.speechSynthesis.getVoices(), 'en');
  if (v) u.voice = v;
  window.speechSynthesis.cancel();
  window.speechSynthesis.speak(u);
  return true;
}
