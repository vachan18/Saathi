import { Ambulance, HeartHandshake, Shield, User } from '@/ui/icons';
import type { IconType } from '@/ui/icons';
import type { ResponderKind } from '@/features/rescue/rescueNetwork';

export const KIND_STYLE: Record<
  ResponderKind,
  { color: string; bg: string; Icon: IconType }
> = {
  ambulance: { color: '#fcb700', bg: 'bg-yellow text-ink', Icon: Ambulance },
  police: { color: '#9aa0ac', bg: 'bg-yellow text-ink', Icon: Shield },
  volunteer: {
    color: '#9aa0ac',
    bg: 'bg-yellow text-ink',
    Icon: HeartHandshake,
  },
  family: { color: '#9aa0ac', bg: 'bg-yellow text-ink', Icon: User },
};

export function formatClock(ms: number): string {
  const s = Math.max(0, Math.floor(ms / 1000));
  return `${String(Math.floor(s / 60))}:${String(s % 60).padStart(2, '0')}`;
}
