import type { PlaceWithDistance } from '@/lib/geo/places';
import type { EmergencyType } from '@/types/emergency';

export interface CareRecommendation {
  readonly place: PlaceWithDistance;
  readonly label: string;
  readonly reason: string;
  /** Optional "if it's this, go here instead" alternative. */
  readonly alternative?: {
    readonly place: PlaceWithDistance;
    readonly when: string;
    readonly label: string;
  };
}

const find = (places: readonly PlaceWithDistance[], re: RegExp) =>
  places.find((p) => re.test(p.name));
const nearestEr = (places: readonly PlaceWithDistance[]) =>
  places.find((p) => p.kind === 'hospital' && p.emergency);

/**
 * The nearest hospital isn't always the right one. Route to the specialist
 * centre that can actually treat this emergency (Bengaluru government
 * specialist hospitals), and say why — so families and crews trust the choice.
 */
export function recommendCare(
  type: EmergencyType,
  places: readonly PlaceWithDistance[]
): CareRecommendation | null {
  const er = nearestEr(places);
  const trauma = find(places, /sanjay gandhi/i);
  const cardiac = find(places, /jayadeva/i);
  const neuro = find(places, /nimhans/i);
  if (type === 'accident' && trauma) {
    return {
      place: trauma,
      label: 'Trauma centre',
      reason:
        'Dedicated accident & trauma hospital — specialist surgeons for road injuries, 24×7.',
      alternative:
        er && er.id !== trauma.id
          ? { place: er, when: 'Minor injury?', label: 'Nearest ER' }
          : undefined,
    };
  }
  if (type === 'safety') {
    const police = places.find((p) => p.kind === 'police');
    return police
      ? {
          place: police,
          label: 'Nearest police',
          reason: 'Closest police station — a patrol is already alerted.',
        }
      : null;
  }
  if (type === 'fire') {
    const fire = places.find((p) => p.kind === 'fire');
    return fire
      ? {
          place: fire,
          label: 'Fire & rescue',
          reason: 'Nearest fire station — call 101 / 112 to dispatch.',
        }
      : null;
  }
  if (!er) return null;
  return {
    place: er,
    label: '24×7 emergency',
    reason: 'Nearest hospital with a round-the-clock emergency department.',
    alternative: cardiac
      ? {
          place: cardiac,
          when: 'Chest pain or heart attack signs?',
          label: 'Cardiac centre',
        }
      : neuro
        ? {
            place: neuro,
            when: 'Head injury, stroke or seizure?',
            label: 'Neuro centre',
          }
        : undefined,
  };
}
