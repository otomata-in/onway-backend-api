/** Everything here is in India time, whatever the clock of the phone or laptop says. */
const IST_OFFSET_MS = 5.5 * 60 * 60 * 1000;
const DAY_MS = 24 * 60 * 60 * 1000;
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/** A date whose UTC getters read as India time. */
function toIst(ms: number): Date {
  return new Date(ms + IST_OFFSET_MS);
}

function istDayNumber(ms: number): number {
  return Math.floor((ms + IST_OFFSET_MS) / DAY_MS);
}

function timeOfDay(ist: Date): string {
  const hours = ist.getUTCHours();
  const minutes = String(ist.getUTCMinutes()).padStart(2, '0');
  return `${hours % 12 || 12}:${minutes} ${hours < 12 ? 'am' : 'pm'}`;
}

/** "Today, 4:30 pm", "5 Jan, 11:00 am", and with the year when it is not this year. */
export function formatWhen(iso: string, nowMs: number = Date.now()): string {
  const ms = Date.parse(iso);
  const ist = toIst(ms);
  const daysAway = istDayNumber(ms) - istDayNumber(nowMs);
  const near = { '-1': 'Yesterday', '0': 'Today', '1': 'Tomorrow' }[String(daysAway)];
  const year =
    ist.getUTCFullYear() === toIst(nowMs).getUTCFullYear() ? '' : ` ${ist.getUTCFullYear()}`;
  const day = near ?? `${ist.getUTCDate()} ${MONTHS[ist.getUTCMonth()]}${year}`;
  return `${day}, ${timeOfDay(ist)}`;
}

export function isPast(iso: string, nowMs: number = Date.now()): boolean {
  return Date.parse(iso) < nowMs;
}

/** Value for `<input type="datetime-local">`. */
export function toIstInput(ms: number): string {
  return toIst(ms).toISOString().slice(0, 16);
}

export function istInputToIso(value: string): string | null {
  const ms = Date.parse(`${value}:00+05:30`);
  return /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(value) && !Number.isNaN(ms)
    ? new Date(ms).toISOString()
    : null;
}

export function callbackQuickPicks(
  nowMs: number = Date.now(),
): readonly { readonly label: string; readonly value: string }[] {
  const tomorrow = toIstInput(nowMs + DAY_MS).slice(0, 10);
  return [
    { label: 'In 1 hour', value: toIstInput(nowMs + 60 * 60 * 1000) },
    { label: 'Tomorrow 10 am', value: `${tomorrow}T10:00` },
    { label: 'Tomorrow 4 pm', value: `${tomorrow}T16:00` },
  ];
}
