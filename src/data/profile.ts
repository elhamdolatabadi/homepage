import { parse } from 'yaml';
import profileSource from '../../content/profile.yaml?raw';
import grantsSource from '../../content/grants.yaml?raw';

type Link = { name: string; link: string };
const p = parse(profileSource) as {
  name: string;
  honour: string;
  email: string;
  contact_note?: string;
  photo: string;
  tagline: string;
  positions: { role: string; place: string; link: string }[];
  links: { google_scholar: string; linkedin: string; x: string };
  lab: Link & { quote: string };
  affiliations: Link[];
  search_description: string;
};
const g = parse(grantsSource) as {
  intro: string;
  grants: { type: string; funder: string; full_name?: string; program: string; link: string }[];
};

export const site = {
  url: 'https://www.elhamdolatabadi.com',
  title: `${p.name} — Safe, human-centred AI for health`,
  description: p.search_description,
};

/** Organisation names that are linked wherever they appear in running text */
export const orgLinks: Record<string, string> = Object.fromEntries(
  [...p.affiliations, p.lab].map((o) => [o.name, o.link]),
);

const KINDS: Record<string, 'award' | 'pi' | 'project' | 'collab'> = {
  award: 'award',
  'principal investigator': 'pi',
  'project grant': 'project',
  'with collaborators': 'collab',
};

export const profile = {
  name: p.name,
  photo: p.photo,
  title: p.positions[0]?.role ?? '',
  chair: p.honour,
  email: p.email,
  contactNote: p.contact_note,
  /** One entry per line; `**x**` highlighted, `*x*` italic */
  tagline: p.tagline.trim().split('\n').map((l) => l.trim()).filter(Boolean),
  positions: p.positions.map((x) => ({ role: x.role, org: x.place, url: x.link })),
  affiliations: p.affiliations,
  lab: p.lab,
  grantsIntro: g.intro,
  grants: g.grants.map((x) => ({
    kind: KINDS[x.type.trim().toLowerCase()] ?? 'pi',
    label: x.type.trim(),
    funder: x.funder,
    full: x.full_name,
    program: x.program,
    url: x.link,
  })),
  links: {
    lab: p.lab.link,
    scholar: p.links.google_scholar,
    linkedin: p.links.linkedin,
    x: p.links.x,
  },
};
