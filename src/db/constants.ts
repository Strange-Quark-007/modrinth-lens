import { GITHUB_URL, GITHUB_USERNAME } from '@/constants/constants';

export const SEARCH_PAGE_SIZE = 100;
export const PROJECT_BATCH_SIZE = 100;
export const VERSION_BATCH_SIZE = 50;
export const UPSERT_BATCH_SIZE = 250;
export const STALE_PENDING_HOURS = 12;

export const MODRINTH_SERVER_USER_AGENT =
  process.env.MODRINTH_USER_AGENT || `${GITHUB_USERNAME}/modrinth-lens/1.0 (${GITHUB_URL})`;
