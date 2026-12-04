/** Stable 4-digit code per incident (like a ride OTP): genuine responders say it to you. */
export function helpCodeFor(incidentId: string): string {
  let h = 7;
  for (const ch of incidentId) h = (h * 31 + ch.charCodeAt(0)) % 9973;
  return String(1000 + (h % 9000)).padStart(4, '0');
}
