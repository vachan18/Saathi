/** How the last SOS ended — lets the "safe" screen speak honestly about false alarms. */
let falseAlarm = false;
export function markFalseAlarm(next: boolean): void {
  falseAlarm = next;
}
export function wasFalseAlarm(): boolean {
  return falseAlarm;
}
