export type ClassValue = string | false | null | undefined;

/**
 * Joins conditional class names cleanly without external dependencies.
 */
export function cn(...values: readonly ClassValue[]): string {
  return values.filter(Boolean).join(' ');
}
