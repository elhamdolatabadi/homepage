import type { APIRoute, GetStaticPaths } from 'astro';
import { conferences } from '../../data/conferences';
import { calendarEvent, utcStamp } from '../../lib/calendar';

const all = conferences.flatMap((c) => [c.lead, ...c.others].map((p) => calendarEvent(c, p)));

export const getStaticPaths: GetStaticPaths = () => all.map((e) => ({ params: { id: e.id } }));

const esc = (s: string) => s.replace(/([,;\\])/g, '\\$1').replace(/\n/g, '\\n');

export const GET: APIRoute = ({ params }) => {
  const e = all.find((a) => a.id === params.id)!;
  const ics = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//elhamdolatabadi.com//EN',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    'BEGIN:VEVENT',
    `UID:${e.id}@elhamdolatabadi.com`,
    `DTSTAMP:${utcStamp(new Date().toISOString())}`,
    `DTSTART:${utcStamp(e.start)}`,
    `DTEND:${utcStamp(e.end)}`,
    `SUMMARY:${esc(e.title)}`,
    `LOCATION:${esc(e.location)}`,
    `DESCRIPTION:${esc(e.details)}`,
    `URL:${e.url}`,
    'END:VEVENT',
    'END:VCALENDAR',
    '',
  ].join('\r\n');
  return new Response(ics, { headers: { 'Content-Type': 'text/calendar; charset=utf-8' } });
};
