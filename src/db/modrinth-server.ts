import { BASE_URL } from '@/constants/constants';
import type { Project, ProjectResult, SearchResults, Version } from '@/types/modrinth';

import { MODRINTH_SERVER_USER_AGENT, PROJECT_BATCH_SIZE, SEARCH_PAGE_SIZE, VERSION_BATCH_SIZE } from './constants';
import { chunkArray, sleep } from './utils';

async function modrinthGet<T>(path: string): Promise<T> {
  const response = await fetch(`${BASE_URL}${path}`, {
    headers: {
      Accept: 'application/json',
      'User-Agent': MODRINTH_SERVER_USER_AGENT,
    },
    cache: 'no-store',
  });

  if (!response.ok) {
    throw new Error(`Modrinth API error ${response.status} on ${path}`);
  }

  return (await response.json()) as T;
}

export async function fetchSearchHits(
  pages: number,
  facet: string[],
  delayMs: number,
  startPage = 0
): Promise<ProjectResult[]> {
  const hits: ProjectResult[] = [];
  for (let page = startPage; page < startPage + pages; page++) {
    const params = new URLSearchParams({
      query: '',
      index: 'newest',
      offset: String(page * SEARCH_PAGE_SIZE),
      limit: String(SEARCH_PAGE_SIZE),
      facets: JSON.stringify([facet]),
    });
    const res = await modrinthGet<SearchResults>(`/v2/search?${params.toString()}`);
    hits.push(...res.hits);
    if (res.hits.length < SEARCH_PAGE_SIZE) {
      break;
    }
    if (delayMs > 0) {
      await sleep(delayMs);
    }
  }
  return hits;
}

export async function fetchProjectsByIds(ids: string[], delayMs: number): Promise<Project[]> {
  const projects: Project[] = [];
  for (const chunk of chunkArray(ids, PROJECT_BATCH_SIZE)) {
    const res = await modrinthGet<Project[]>(`/v2/projects?ids=${encodeURIComponent(JSON.stringify(chunk))}`);
    projects.push(...res);
    if (delayMs > 0) {
      await sleep(delayMs);
    }
  }
  return projects;
}

export async function fetchVersionsByIds(ids: string[], delayMs: number): Promise<Version[]> {
  const versions: Version[] = [];
  for (const chunk of chunkArray(ids, VERSION_BATCH_SIZE)) {
    const res = await modrinthGet<Version[]>(`/v2/versions?ids=${encodeURIComponent(JSON.stringify(chunk))}`);
    versions.push(...res);
    if (delayMs > 0) {
      await sleep(delayMs);
    }
  }
  return versions;
}
