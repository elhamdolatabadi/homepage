export function fmtDay(iso: string, timeZone: string) {
  return new Intl.DateTimeFormat('en-GB', { weekday: 'short', day: 'numeric', month: 'short', timeZone }).format(new Date(iso));
}

export function fmtTime(iso: string, timeZone: string) {
  return new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit', hour12: false, timeZone }).format(new Date(iso));
}

const ABBR: Record<string, [standard: string, summer: string]> = {
  'Australia/Sydney': ['AEST', 'AEDT'],
  'Europe/Paris': ['CET', 'CEST'],
  'America/Toronto': ['EST', 'EDT'],
  'America/Vancouver': ['PST', 'PDT'],
};

export function tzAbbr(iso: string, timeZone: string) {
  const d = new Date(iso);
  const offset = (tz: string, date: Date) => {
    const p = new Intl.DateTimeFormat('en-US', { timeZone: tz, timeZoneName: 'longOffset' }).formatToParts(date);
    const m = p.find((x) => x.type === 'timeZoneName')?.value.match(/([+-])(\d{2}):?(\d{2})?/);
    return m ? (m[1] === '-' ? -1 : 1) * (+m[2] * 60 + +(m[3] ?? 0)) : 0;
  };
  const pair = ABBR[timeZone];
  if (!pair) {
    const parts = new Intl.DateTimeFormat('en-US', { timeZone, timeZoneName: 'short' }).formatToParts(d);
    return parts.find((p) => p.type === 'timeZoneName')?.value ?? '';
  }
  const y = d.getUTCFullYear();
  const std = Math.min(offset(timeZone, new Date(Date.UTC(y, 0, 1))), offset(timeZone, new Date(Date.UTC(y, 6, 1))));
  return offset(timeZone, d) === std ? pair[0] : pair[1];
}

export function fmtRange(start: string, end: string, timeZone: string) {
  return `${fmtTime(start, timeZone)}–${fmtTime(end, timeZone)}`;
}
