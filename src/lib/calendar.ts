import type { Conference, Presentation } from '../data/conferences';
import { publications } from '../data/publications';
import { site } from '../data/profile';

/** `2026-12-09T23:00:00.000Z` → `20261209T230000Z` (iCalendar / Google format) */
export const utcStamp = (iso: string) => new Date(iso).toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');

export function calendarEvent(conf: Conference, pres: Presentation) {
  const pub = publications.find((p) => p.id === pres.paperId)!;
  const url = `${site.url}/#${pub.id}`;
  return {
    id: pub.id,
    title: `${pres.nickname} poster ${pres.poster} · ${conf.name} ${conf.edition}`,
    location: [`${conf.name} ${conf.edition} ${pres.city}`, pres.venue, `Poster ${pres.poster}`].filter(Boolean).join(', '),
    details: `${pub.title}\n${url}`,
    url,
    start: pres.start,
    end: pres.end,
  };
}

type Event = ReturnType<typeof calendarEvent>;

export const googleCalendarUrl = (e: Event) =>
  'https://calendar.google.com/calendar/render?' +
  new URLSearchParams({
    action: 'TEMPLATE',
    text: e.title,
    dates: `${utcStamp(e.start)}/${utcStamp(e.end)}`,
    details: e.details,
    location: e.location,
  });

export const outlookCalendarUrl = (e: Event) =>
  'https://outlook.live.com/calendar/0/action/compose?' +
  new URLSearchParams({
    rru: 'addevent',
    subject: e.title,
    startdt: new Date(e.start).toISOString(),
    enddt: new Date(e.end).toISOString(),
    body: e.details,
    location: e.location,
  });
