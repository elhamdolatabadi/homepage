export interface BibEntry {
  type: string;
  key: string;
  /** Field names lower-cased, in source order */
  fields: [string, string][];
}

/** Parse BibTeX text. Text outside `@type{…}` entries (comments) is ignored, as are @comment/@string/@preamble. */
export function parseBibtex(src: string): BibEntry[] {
  const entries: BibEntry[] = [];
  let i = 0;
  while ((i = src.indexOf('@', i)) !== -1) {
    const m = /^@\s*(\w+)\s*([{(])/.exec(src.slice(i));
    if (!m) {
      i++;
      continue;
    }
    const type = m[1].toLowerCase();
    const close = m[2] === '{' ? '}' : ')';
    const j = i + m[0].length;
    const end = matching(src, j - 1, m[2], close);
    const body = src.slice(j, end);
    i = end + 1;
    if (['comment', 'string', 'preamble'].includes(type)) continue;

    const comma = body.indexOf(',');
    const key = body.slice(0, comma).trim();
    entries.push({ type, key, fields: parseFields(body.slice(comma + 1)) });
  }
  return entries;
}

function matching(s: string, open: number, o: string, c: string): number {
  let depth = 0;
  for (let k = open; k < s.length; k++) {
    if (s[k] === '\\') k++;
    else if (s[k] === o) depth++;
    else if (s[k] === c && --depth === 0) return k;
  }
  return s.length;
}

function parseFields(s: string): [string, string][] {
  const out: [string, string][] = [];
  let k = 0;
  while (k < s.length) {
    const m = /^[\s,]*([\w-]+)\s*=\s*/.exec(s.slice(k));
    if (!m) break;
    k += m[0].length;
    let value: string;
    if (s[k] === '{') {
      const end = matching(s, k, '{', '}');
      value = s.slice(k + 1, end);
      k = end + 1;
    } else if (s[k] === '"') {
      let end = k + 1;
      let depth = 0;
      for (; end < s.length; end++) {
        if (s[end] === '\\') end++;
        else if (s[end] === '{') depth++;
        else if (s[end] === '}') depth--;
        else if (s[end] === '"' && depth === 0) break;
      }
      value = s.slice(k + 1, end);
      k = end + 1;
    } else {
      const m2 = /^[^,}\s]+/.exec(s.slice(k));
      value = m2 ? m2[0] : '';
      k += value.length;
    }
    out.push([m[1].toLowerCase(), value.replace(/\s+/g, ' ').trim()]);
  }
  return out;
}

const ACCENTS: Record<string, string> = {
  "'": '\u0301', '`': '\u0300', '^': '\u0302', '"': '\u0308', '~': '\u0303',
  '=': '\u0304', '.': '\u0307', u: '\u0306', v: '\u030c', H: '\u030b', c: '\u0327', k: '\u0328',
};
const LETTERS: Record<string, string> = {
  o: 'ø', O: 'Ø', ss: 'ß', ae: 'æ', AE: 'Æ', oe: 'œ', OE: 'Œ', aa: 'å', AA: 'Å', l: 'ł', L: 'Ł', i: 'ı', j: 'ȷ',
};

/** Turn LaTeX-flavoured BibTeX text into plain Unicode text. */
export function latexToText(s: string): string {
  return s
    .replace(/\\([`'^"~=.]|[uvHck](?![a-zA-Z]))\s*\{?\\?([a-zA-Z])\}?/g, (_, a, ch) => (ch + ACCENTS[a]).normalize('NFC'))
    .replace(/\\(ss|ae|AE|oe|OE|aa|AA|o|O|l|L|i|j)(?![a-zA-Z])\s?/g, (_, l) => LETTERS[l])
    .replace(/\\([&%$#_{}])/g, '$1')
    .replace(/\\textemdash\b\s?|---/g, '—')
    .replace(/\\textendash\b\s?|--/g, '–')
    .replace(/~/g, '\u00a0')
    .replace(/[{}]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

/** `Dolatabadi, Elham and Taati, Babak and others` → names in "First Last" order, plus whether the list is truncated */
export function splitAuthors(s: string): { names: string[]; etAl: boolean } {
  const parts = s.split(/\s+and\s+/i).map((p) => p.trim()).filter(Boolean);
  const etAl = parts.some((p) => p.toLowerCase() === 'others');
  const names = parts
    .filter((p) => p.toLowerCase() !== 'others')
    .map((p) => {
      const [last, first] = p.split(/\s*,\s*/, 2);
      return latexToText(first ? `${first} ${last}` : last);
    });
  return { names, etAl };
}
