import { BASE_PROJECT_TYPE_FACET, BASE_PROJECT_TYPES } from '@/hooks/modrinth/client';
import { getPositiveDiffMs } from '@/lib/utils';
import type { ProjectResult, Version } from '@/types/modrinth';
import type { BaseProjectType } from '@/types/types';

import {
  getFinalizedProjectIds,
  getStalePendingProjectIds,
  getSyncCursor,
  setSyncCursor,
  upsertApprovalRows,
} from './approvals-repo';
import { fetchProjectsByIds, fetchSearchHits, fetchVersionsByIds } from './modrinth-server';
import { approvalsSchema } from './neon';
import type { ApprovalUpsertRow, SyncApprovalsOptions, SyncApprovalsResult } from './types';

const BACKFILL_PAGE_KEY = 'backfill_page';
const BACKFILL_TYPE_KEY = 'backfill_type_index';

async function syncHitMap(
  hitById: Map<string, ProjectResult>,
  includeStalePending: boolean,
  delayMs: number
): Promise<SyncApprovalsResult> {
  const candidateIds = Array.from(hitById.keys());
  const finalIds = await getFinalizedProjectIds(candidateIds);
  const stalePendingIds = includeStalePending ? await getStalePendingProjectIds(100) : [];

  const idsToFetch = new Set<string>(stalePendingIds);
  for (const id of candidateIds) {
    if (!finalIds.has(id)) {
      idsToFetch.add(id);
    }
  }

  const fetchList = Array.from(idsToFetch);
  if (fetchList.length === 0) {
    return {
      scannedHits: candidateIds.length,
      skippedFinal: finalIds.size,
      recheckedPending: stalePendingIds.length,
      upserted: 0,
    };
  }

  const projects = await fetchProjectsByIds(fetchList, delayMs);
  const firstVersionIds = Array.from(
    new Set(projects.map((p) => p.versions?.[0]).filter((id): id is string => Boolean(id)))
  );
  const versions = firstVersionIds.length > 0 ? await fetchVersionsByIds(firstVersionIds, delayMs) : [];

  const earliestByProjectId = new Map<string, Version>();
  for (const version of versions) {
    earliestByProjectId.set(version.project_id, version);
  }

  const rows: ApprovalUpsertRow[] = projects.map((project) => {
    const hit = hitById.get(project.id);
    const earliestPublished = earliestByProjectId.get(project.id)?.date_published ?? null;
    const approved = project.approved ?? null;
    const projectTypes = hit?.all_project_types?.length ? hit.all_project_types : [project.project_type];

    return {
      project_id: project.id,
      slug: project.slug ?? project.id,
      title: project.title,
      project_type: project.project_type,
      project_types: projectTypes,
      published: project.published,
      queued: project.queued ?? null,
      earliest_version_published: earliestPublished,
      approved,
      approval_delay_ms: getPositiveDiffMs(earliestPublished, approved),
      is_final: Boolean(approved),
    };
  });

  await upsertApprovalRows(rows);

  return {
    scannedHits: candidateIds.length,
    skippedFinal: finalIds.size,
    recheckedPending: stalePendingIds.length,
    upserted: rows.length,
  };
}

/**
 * Sync newest Modrinth project approval timelines into Neon.
 * Skips projects already finalized in the database and refreshes stale pending rows.
 */
export async function syncRecentApprovals(options: SyncApprovalsOptions = {}): Promise<SyncApprovalsResult> {
  const { globalPages = 1, perTypePages = 0, startPage = 0, delayMs = 0, ensureSchema = false } = options;

  if (ensureSchema) {
    await approvalsSchema();
  }

  const hitById = new Map<string, ProjectResult>();

  if (globalPages > 0) {
    for (const hit of await fetchSearchHits(globalPages, BASE_PROJECT_TYPE_FACET, delayMs, startPage)) {
      hitById.set(hit.project_id, hit);
    }
  }

  if (perTypePages > 0) {
    for (const type of BASE_PROJECT_TYPES as readonly BaseProjectType[]) {
      for (const hit of await fetchSearchHits(perTypePages, [`project_type:${type}`], delayMs, startPage)) {
        if (!hitById.has(hit.project_id)) {
          hitById.set(hit.project_id, hit);
        }
      }
    }
  }

  return syncHitMap(hitById, true, delayMs);
}

/**
 * Advance backward backfill by 1 page (100 projects) for one rotating project type.
 * Stops automatically once every type reaches `maxPagesPerType` (e.g. 20 = 2,000/type).
 */
export async function runBackfillStep(options: { maxPagesPerType?: number; delayMs?: number } = {}) {
  const { maxPagesPerType = 20, delayMs = 100 } = options;
  await approvalsSchema();

  const rawPage = await getSyncCursor(BACKFILL_PAGE_KEY);
  const page = rawPage > 0 ? rawPage : 1;
  const typeIndex = (await getSyncCursor(BACKFILL_TYPE_KEY)) % BASE_PROJECT_TYPES.length;

  if (page > maxPagesPerType) {
    return { done: true, page, upserted: 0 };
  }

  const projectType = BASE_PROJECT_TYPES[typeIndex];
  const hitById = new Map<string, ProjectResult>();
  for (const hit of await fetchSearchHits(1, [`project_type:${projectType}`], delayMs, page)) {
    hitById.set(hit.project_id, hit);
  }

  const result = await syncHitMap(hitById, false, delayMs);

  const nextTypeIndex = (typeIndex + 1) % BASE_PROJECT_TYPES.length;
  const nextPage = nextTypeIndex === 0 ? page + 1 : page;
  await setSyncCursor(BACKFILL_TYPE_KEY, nextTypeIndex);
  await setSyncCursor(BACKFILL_PAGE_KEY, nextPage);

  return { done: false, projectType, page, ...result };
}
