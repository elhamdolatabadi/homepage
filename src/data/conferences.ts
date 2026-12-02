import { parse } from 'yaml';
import source from '../../content/conference.yaml?raw';
import { publications } from './publications';

/**
 * Conference announcement, driven by content/conference.yaml.
 * Between `featureFrom` and `featureUntil` the site shows a one-line note at the top and a first-visit pop-up.
 */

export interface Presentation {
  paperId: string;
  nickname: string;
  city: string;
  timeZone: string;
  poster: string;
  venue?: string;
  /** One-line pop-up message */
  message?: string;
  /** ISO-8601 instants (UTC) */
  start: string;
  end: string;
}

export interface Conference {
  /** e.g. `neurips-2026` */
  slug: string;
  name: string;
  edition: string;
  featureFrom: string;
  featureUntil: string;
  lead: Presentation;
  others: Presentation[];
}

/** Wall-clock time in an IANA zone → UTC ISO string, e.g. ('2026-12-10', '10:00', 'Australia/Sydney') → '2026-12-09T23:00:00.000Z' */
export function zonedToIso(date: string, time: string, timeZone: string): string {
  const [y, mo, d] = date.split('-').map(Number);
  const [h, mi] = time.split(':').map(Number);
  const wall = Date.UTC(y, mo - 1, d, h, mi);
  const offsetAt = (t: number) => {
    const parts = Object.fromEntries(
      new Intl.DateTimeFormat('en-US', { timeZone, hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric' })
        .formatToParts(t)
        .map((x) => [x.type, Number(x.value)]),
    );
    return Date.UTC(parts.year, parts.month - 1, parts.day, parts.hour, parts.minute) - t;
  };
  let t = wall - offsetAt(wall);
  t = wall - offsetAt(t);
  return new Date(t).toISOString();
}

type Raw = {
  show?: boolean;
  name: string;
  show_from: string;
  show_until: string;
  presentations: {
    paper: string;
    short_name: string;
    city: string;
    poster: string | number;
    venue?: string;
    message?: string;
    date: string;
    time: string;
    timezone: string;
  }[];
};

const HOME_TZ = 'America/Toronto';

function load(raw: Raw | null): Conference[] {
  if (!raw || raw.show === false || !raw.presentations?.length) return [];
  const pres: Presentation[] = raw.presentations.map((x) => {
    if (!publications.some((p) => p.id === x.paper)) {
      throw new Error(`content/conference.yaml: paper "${x.paper}" is not in content/publications.bib. Use the ID after "@inproceedings{" (or "@article{").`);
    }
    const [from, to] = String(x.time).split(/\s*[-–]\s*/);
    return {
      paperId: x.paper,
      nickname: x.short_name,
      city: x.city,
      timeZone: x.timezone,
      poster: String(x.poster),
      venue: x.venue,
      message: x.message,
      start: zonedToIso(String(x.date), from, x.timezone),
      end: zonedToIso(String(x.date), to ?? from, x.timezone),
    };
  });
  const [name, edition = ''] = raw.name.split(/\s+(?=\d{4}$)/);
  return [
    {
      slug: raw.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''),
      name,
      edition,
      featureFrom: zonedToIso(String(raw.show_from), '00:00', HOME_TZ),
      featureUntil: zonedToIso(String(raw.show_until), '23:59', HOME_TZ),
      lead: pres[0],
      others: pres.slice(1),
    },
  ];
}

export const conferences: Conference[] = load(parse(source));

/** Conferences whose announcement has not finished being shown, used at build time. */
export function upcomingOrActive(now: Date = new Date()): Conference[] {
  return conferences.filter((c) => now <= new Date(c.featureUntil));
}
