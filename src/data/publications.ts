import bibSource from '../../content/publications.bib?raw';
import { parseBibtex, latexToText, splitAuthors, type BibEntry } from '../lib/bibtex';

export interface Publication {
  id: string;
  title: string;
  authors: string[];
  /** true when the author list ends in "and others" */
  etAl?: boolean;
  venue: string;
  /** Badge such as "NeurIPS 2026", from the optional `abbr` field */
  venueShort?: string;
  year: number;
  /** Paper-specific topics, used for the keyword filter */
  keywords: string[];
  selected?: boolean;
  links: { paper?: string; code?: string; data?: string };
  /** Standard BibTeX for the "Cite" button, without the website-only fields */
  bibtex: string;
}

/** Fields that only drive the website and are left out of "Cite" */
const SITE_FIELDS = new Set(['abbr', 'keywords', 'code', 'data', 'selected']);

function toPublication(e: BibEntry): Publication | undefined {
  const f = Object.fromEntries(e.fields);
  const year = parseInt(f.year, 10);
  if (!f.title || !f.author || !year) {
    console.warn(`[publications.bib] Skipping "${e.key}": it needs a title, author and year.`);
    return undefined;
  }
  const { names, etAl } = splitAuthors(f.author);
  const arxivId = f.eprint && /arxiv/i.test(f.archiveprefix ?? f.journal ?? 'arxiv') ? f.eprint : undefined;
  const venue = latexToText(
    f.journal ?? f.booktitle ?? f.howpublished ?? f.publisher ?? f.school ?? f.institution ?? (arxivId ? `arXiv preprint arXiv:${arxivId}` : ''),
  );
  const paper = f.url ?? (arxivId ? `https://arxiv.org/abs/${arxivId}` : f.doi ? `https://doi.org/${f.doi}` : undefined);
  const std = e.fields.filter(([k]) => !SITE_FIELDS.has(k));
  const width = Math.max(...std.map(([k]) => k.length));

  return {
    id: e.key,
    title: latexToText(f.title),
    authors: names,
    etAl,
    venue,
    venueShort: f.abbr ? `${latexToText(f.abbr)} ${year}` : undefined,
    year,
    keywords: (f.keywords ?? '').split(/[,;]/).map((k) => latexToText(k)).filter(Boolean),
    selected: /^(true|yes|1)$/i.test(f.selected ?? ''),
    links: { paper, code: f.code, data: f.data },
    bibtex: [`@${e.type}{${e.key},`, ...std.map(([k, v], i) => `  ${k.padEnd(width)} = {${v}}${i < std.length - 1 ? ',' : ''}`), '}'].join('\n'),
  };
}

const seen = new Set<string>();
export const publications: Publication[] = parseBibtex(bibSource)
  .map(toPublication)
  .filter((p): p is Publication => {
    if (!p) return false;
    if (seen.has(p.id)) {
      console.warn(`[publications.bib] "${p.id}" appears twice; keeping the first one.`);
      return false;
    }
    seen.add(p.id);
    return true;
  })
  // Newest year first; within a year, keep the order of the file
  .map((p, i) => ({ p, i }))
  .sort((a, b) => b.p.year - a.p.year || a.i - b.i)
  .map(({ p }) => p);

export function paperUrl(p: Publication): string {
  return p.links.paper ?? `https://scholar.google.com/scholar?q=${encodeURIComponent(p.title)}`;
}
