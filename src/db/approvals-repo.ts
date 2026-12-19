import { STALE_PENDING_HOURS, UPSERT_BATCH_SIZE } from './constants';
import { getDatabase } from './neon';
import type { ApprovalUpsertRow } from './types';
import { chunkArray } from './utils';

export async function getFinalizedProjectIds(candidateIds: string[]): Promise<Set<string>> {
  if (candidateIds.length === 0) {
    return new Set();
  }
  const sql = getDatabase();
  const rows = (await sql`
    SELECT project_id
    FROM project_approvals
    WHERE project_id = ANY(${candidateIds}::text[])
      AND is_final = true
  `) as Array<{ project_id: string }>;

  return new Set(rows.map((r) => r.project_id));
}

export async function getStalePendingProjectIds(limit = 100): Promise<string[]> {
  const sql = getDatabase();
  const rows = (await sql`
    SELECT project_id
    FROM project_approvals
    WHERE is_final = false
      AND published > NOW() - INTERVAL '90 days'
      AND updated_at < NOW() - (${STALE_PENDING_HOURS} * INTERVAL '1 hour')
    ORDER BY updated_at ASC
    LIMIT ${limit}
  `) as Array<{ project_id: string }>;

  return rows.map((r) => r.project_id);
}

export async function upsertApprovalRows(rows: ApprovalUpsertRow[]): Promise<void> {
  if (rows.length === 0) {
    return;
  }
  const sql = getDatabase();
  for (const batch of chunkArray(rows, UPSERT_BATCH_SIZE)) {
    await sql`
      INSERT INTO project_approvals (
        project_id, slug, title, project_type, project_types,
        published, queued, earliest_version_published, approved,
        approval_delay_ms, is_final, updated_at
      )
      SELECT
        r.project_id, r.slug, r.title, r.project_type, r.project_types,
        r.published, r.queued, r.earliest_version_published, r.approved,
        r.approval_delay_ms, r.is_final, NOW()
      FROM jsonb_to_recordset(${JSON.stringify(batch)}::jsonb) AS r(
        project_id TEXT,
        slug TEXT,
        title TEXT,
        project_type TEXT,
        project_types TEXT[],
        published TIMESTAMPTZ,
        queued TIMESTAMPTZ,
        earliest_version_published TIMESTAMPTZ,
        approved TIMESTAMPTZ,
        approval_delay_ms BIGINT,
        is_final BOOLEAN
      )
      ON CONFLICT (project_id) DO UPDATE SET
        slug = EXCLUDED.slug,
        title = EXCLUDED.title,
        project_type = EXCLUDED.project_type,
        project_types = EXCLUDED.project_types,
        queued = EXCLUDED.queued,
        earliest_version_published = EXCLUDED.earliest_version_published,
        approved = EXCLUDED.approved,
        approval_delay_ms = EXCLUDED.approval_delay_ms,
        is_final = EXCLUDED.is_final,
        updated_at = NOW()
      WHERE project_approvals.is_final = false
    `;
  }
}

export async function getSyncCursor(key: string): Promise<number> {
  const sql = getDatabase();
  const rows = (await sql`
    SELECT value FROM sync_cursors WHERE key = ${key} LIMIT 1
  `) as Array<{ value: number }>;
  return rows[0]?.value ?? 0;
}

export async function setSyncCursor(key: string, value: number): Promise<void> {
  const sql = getDatabase();
  await sql`
    INSERT INTO sync_cursors (key, value, updated_at)
    VALUES (${key}, ${value}, NOW())
    ON CONFLICT (key) DO UPDATE SET
      value = EXCLUDED.value,
      updated_at = NOW()
  `;
}
