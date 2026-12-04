export function haptic(pattern: number | number[] = 12): void {
  try {
    if ('vibrate' in navigator) navigator.vibrate(pattern);
  } catch {
    // unsupported
  }
}

export const spring = {
  type: 'spring',
  stiffness: 520,
  damping: 34,
  mass: 0.8,
} as const;
export const softSpring = {
  type: 'spring',
  stiffness: 260,
  damping: 30,
} as const;
