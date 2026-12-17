/** Base URL for public Modrinth API requests. */
export const BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL ?? '';

/** Locale used for request-time translations. */
export const DEFAULT_LOCALE = 'en-US';

/** Public Modrinth website origin. */
export const MODRINTH_URL = 'https://modrinth.com';

/** Public Modrinth API documentation URL. */
export const MODRINTH_API_DOCS_URL = 'https://docs.modrinth.com/api/';

/** Application creator attribution. */
export const CREATOR_NAME = 'Strange Quark';

/** Creator GitHub profile URL. */
export const CREATOR_URL = 'https://github.com/Strange-Quark-007';

/** Source repository and issue tracker links. */
export const GITHUB_URL = 'https://github.com/Strange-Quark-007/modrinth-lens';

/** Issue tracker URL for the source repository. */
export const ISSUES_URL = `${GITHUB_URL}/issues`;
