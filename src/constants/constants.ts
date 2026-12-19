/** Base URL for public Modrinth API requests. */
export const BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL ?? '';

/** Shared semantic palette for multi-category insight charts. */
export const CHART_PALETTE = {
  emerald: '#10b981',
  sky: '#0ea5e9',
  violet: '#8b5cf6',
  amber: '#f59e0b',
  orange: '#f97316',
  rose: '#f43f5e',
  teal: '#14b8a6',
} as const;

/** Repeating chart color palette, in display order. */
export const CHART_COLORS = [
  CHART_PALETTE.emerald,
  CHART_PALETTE.sky,
  CHART_PALETTE.violet,
  CHART_PALETTE.amber,
  CHART_PALETTE.teal,
] as const;

/** Locale used for request-time translations. */
export const DEFAULT_LOCALE = 'en-US';

/** Public Modrinth website origin. */
export const MODRINTH_URL = 'https://modrinth.com';

/** Public Modrinth API documentation URL. */
export const MODRINTH_API_DOCS_URL = 'https://docs.modrinth.com/api/';

/** Application creator attribution. */
export const CREATOR_NAME = 'Strange Quark';

/** Creator GitHub Username. */
export const GITHUB_USERNAME = 'Strange-Quark-007';

/** Creator GitHub profile URL. */
export const CREATOR_URL = `https://github.com/${GITHUB_USERNAME}`;

/** Source repository and issue tracker links. */
export const GITHUB_URL = `${CREATOR_URL}/modrinth-lens`;

/** Issue tracker URL for the source repository. */
export const ISSUES_URL = `${GITHUB_URL}/issues`;
