const base = import.meta.env.BASE_URL.replace(/\/$/, '');

/** Prefix a root-relative path with the deploy base, e.g. `/publications` → `/repo/publications`. */
export const withBase = (path: string) => `${base}${path}`;

/** Strip the deploy base from a pathname so routes can be compared as `/`, `/publications`, … */
export const stripBase = (pathname: string) => pathname.slice(base.length).replace(/\/$/, '') || '/';
