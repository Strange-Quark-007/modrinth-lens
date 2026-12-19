import { BASE_PROJECT_TYPES } from '@/hooks/modrinth/client';
import type { ProjectTypeFilter, PublicationDelayBuckets } from '@/types/types';

import { getDatabase } from './neon';
import type {
  ApprovalDelayApiResponse,
  ApprovalTrendsApiResponse,
  BucketProjectRow,
  DailyApprovalTrendPoint,
  PublicationSummaryProject,
  PublicationTimesApiResponse,
} from './types';

const ONE_DAY_MS = 24 * 60 * 60 * 1000;
const SEVEN_DAYS_MS = 7 * ONE_DAY_MS;
const THIRTY_DAYS_MS = 30 * ONE_DAY_MS;
const NINETY_DAYS_MS = 90 * ONE_DAY_MS;
const ONE_EIGHTY_DAYS_MS = 180 * ONE_DAY_MS;

const BUCKET_BOUNDS: Record<keyof PublicationDelayBuckets, { min: number; max: number | null }> = {
  under1d: { min: 0, max: ONE_DAY_MS },
  oneTo7d: { min: ONE_DAY_MS, max: SEVEN_DAYS_MS },
  sevenTo30d: { min: SEVEN_DAYS_MS, max: THIRTY_DAYS_MS },
  thirtyTo90d: { min: THIRTY_DAYS_MS, max: NINETY_DAYS_MS },
  ninetyTo180d: { min: NINETY_DAYS_MS, max: ONE_EIGHTY_DAYS_MS },
  over180d: { min: ONE_EIGHTY_DAYS_MS, max: null },
};

function createEmptyBuckets(): PublicationDelayBuckets {
  return {
    under1d: 0,
    oneTo7d: 0,
    sevenTo30d: 0,
    thirtyTo90d: 0,
    ninetyTo180d: 0,
    over180d: 0,
  };
}

function createEmptyBucketTypeCounts(): Record<keyof PublicationDelayBuckets, Record<string, number>> {
  return {
    under1d: {},
    oneTo7d: {},
    sevenTo30d: {},
    thirtyTo90d: {},
    ninetyTo180d: {},
    over180d: {},
  };
}

/** Compute aggregated publication-time metrics for a sample in Postgres. */
export async function getPublicationTimesMetrics(
  projectType: ProjectTypeFilter,
  limit: number
): Promise<PublicationTimesApiResponse> {
  const sql = getDatabase();
  const isAll = projectType === 'all';

  const rows = (await sql`
    WITH sample AS (
      SELECT
        project_id,
        slug,
        title,
        project_types,
        approval_delay_ms::bigint AS approval_delay_ms,
        updated_at
      FROM project_approvals
      WHERE is_final = true
        AND approval_delay_ms IS NOT NULL
        AND (${isAll}::boolean OR ${projectType}::text = ANY(project_types))
      ORDER BY approved DESC
      LIMIT ${limit}
    ),
    bucketed AS (
      SELECT
        *,
        CASE
          WHEN approval_delay_ms < ${ONE_DAY_MS}::bigint THEN 'under1d'
          WHEN approval_delay_ms < ${SEVEN_DAYS_MS}::bigint THEN 'oneTo7d'
          WHEN approval_delay_ms < ${THIRTY_DAYS_MS}::bigint THEN 'sevenTo30d'
          WHEN approval_delay_ms < ${NINETY_DAYS_MS}::bigint THEN 'thirtyTo90d'
          WHEN approval_delay_ms < ${ONE_EIGHTY_DAYS_MS}::bigint THEN 'ninetyTo180d'
          ELSE 'over180d'
        END AS bucket
      FROM sample
    ),
    stats AS (
      SELECT
        COUNT(*)::int AS sample_size,
        percentile_cont(0.5) WITHIN GROUP (ORDER BY approval_delay_ms) AS median_ms,
        percentile_cont(0.9) WITHIN GROUP (ORDER BY approval_delay_ms) AS p90_ms,
        MIN(approval_delay_ms)::double precision AS min_ms,
        MAX(approval_delay_ms)::double precision AS max_ms,
        (EXTRACT(EPOCH FROM MAX(updated_at)) * 1000)::double precision AS updated_at_ms
      FROM sample
    ),
    min_item AS (
      SELECT project_id, slug, title, approval_delay_ms::double precision AS approval_delay_ms
      FROM sample
      ORDER BY approval_delay_ms ASC, project_id ASC
      LIMIT 1
    ),
    max_item AS (
      SELECT project_id, slug, title, approval_delay_ms::double precision AS approval_delay_ms
      FROM sample
      ORDER BY approval_delay_ms DESC, project_id ASC
      LIMIT 1
    ),
    bucket_counts AS (
      SELECT bucket, COUNT(*)::int AS count
      FROM bucketed
      GROUP BY bucket
    ),
    bucket_type_counts AS (
      SELECT bucket, ptype, COUNT(*)::int AS count
      FROM bucketed,
      LATERAL unnest(
        CASE WHEN ${isAll}::boolean THEN project_types ELSE ARRAY[${projectType}]::text[] END
      ) AS ptype
      GROUP BY bucket, ptype
    )
    SELECT json_build_object(
      'stats', (SELECT row_to_json(stats) FROM stats),
      'min_item', (SELECT row_to_json(min_item) FROM min_item),
      'max_item', (SELECT row_to_json(max_item) FROM max_item),
      'bucket_counts', COALESCE((SELECT json_agg(bucket_counts) FROM bucket_counts), '[]'::json),
      'bucket_type_counts', COALESCE((SELECT json_agg(bucket_type_counts) FROM bucket_type_counts), '[]'::json)
    ) AS payload
  `) as Array<{
    payload: {
      stats: {
        sample_size: number;
        median_ms: number | null;
        p90_ms: number | null;
        min_ms: number | null;
        max_ms: number | null;
        updated_at_ms: number | null;
      };
      min_item: PublicationSummaryProject | null;
      max_item: PublicationSummaryProject | null;
      bucket_counts: Array<{ bucket: keyof PublicationDelayBuckets; count: number }>;
      bucket_type_counts: Array<{ bucket: keyof PublicationDelayBuckets; ptype: string; count: number }>;
    };
  }>;

  const payload = rows[0]?.payload;
  const buckets = createEmptyBuckets();
  const bucketTypeCounts = createEmptyBucketTypeCounts();

  for (const row of payload?.bucket_counts ?? []) {
    if (row.bucket in buckets) {
      buckets[row.bucket] = row.count;
    }
  }

  for (const row of payload?.bucket_type_counts ?? []) {
    if (row.bucket in bucketTypeCounts) {
      bucketTypeCounts[row.bucket][row.ptype] = row.count;
    }
  }

  return {
    medianMs: payload?.stats.median_ms ?? null,
    p90Ms: payload?.stats.p90_ms ?? null,
    minMs: payload?.stats.min_ms ?? null,
    maxMs: payload?.stats.max_ms ?? null,
    minItem: payload?.min_item ?? null,
    maxItem: payload?.max_item ?? null,
    buckets,
    bucketTypeCounts,
    sampleSize: payload?.stats.sample_size ?? 0,
    requestedSampleSize: limit,
    dataUpdatedAt: payload?.stats.updated_at_ms ?? Date.now(),
  };
}

/** Fetch individual projects inside a clicked publication-time bucket. */
export async function getBucketProjects(
  projectType: ProjectTypeFilter,
  limit: number,
  bucket: keyof PublicationDelayBuckets,
  bucketLimit = 100
): Promise<BucketProjectRow[]> {
  const sql = getDatabase();
  const isAll = projectType === 'all';
  const bounds = BUCKET_BOUNDS[bucket];

  const rows = (await sql`
    WITH sample AS (
      SELECT
        project_id,
        slug,
        title,
        project_type,
        project_types,
        approval_delay_ms::double precision AS approval_delay_ms,
        approved
      FROM project_approvals
      WHERE is_final = true
        AND approval_delay_ms IS NOT NULL
        AND (${isAll}::boolean OR ${projectType}::text = ANY(project_types))
      ORDER BY approved DESC
      LIMIT ${limit}
    )
    SELECT
      project_id,
      slug,
      title,
      project_type,
      project_types,
      approval_delay_ms,
      approved::text AS approved
    FROM sample
    WHERE approval_delay_ms >= ${bounds.min}::double precision
      AND (${bounds.max === null}::boolean OR approval_delay_ms < ${bounds.max ?? 0}::double precision)
    ORDER BY approval_delay_ms ASC, title ASC
    LIMIT ${bucketLimit}
  `) as BucketProjectRow[];

  return rows;
}

/** Compute median and p90 approval delay across all downloadable project types. */
export async function getApprovalDelayByType(limit: number): Promise<ApprovalDelayApiResponse> {
  const sql = getDatabase();
  const types = [...BASE_PROJECT_TYPES] as string[];

  const rows = (await sql`
    WITH types AS (
      SELECT unnest(${types}::text[]) AS ptype
    ),
    per_type AS (
      SELECT
        t.ptype,
        s.approval_delay_ms,
        s.updated_at
      FROM types t
      CROSS JOIN LATERAL (
        SELECT approval_delay_ms, updated_at
        FROM project_approvals
        WHERE is_final = true
          AND approval_delay_ms IS NOT NULL
          AND t.ptype = ANY(project_types)
        ORDER BY approved DESC
        LIMIT ${limit}
      ) s
    )
    SELECT
      ptype AS type,
      COUNT(*)::int AS sample_size,
      percentile_cont(0.5) WITHIN GROUP (ORDER BY approval_delay_ms) AS median_ms,
      percentile_cont(0.9) WITHIN GROUP (ORDER BY approval_delay_ms) AS p90_ms,
      (EXTRACT(EPOCH FROM MAX(updated_at)) * 1000)::double precision AS updated_at_ms
    FROM per_type
    GROUP BY ptype
  `) as Array<{
    type: string;
    sample_size: number;
    median_ms: number | null;
    p90_ms: number | null;
    updated_at_ms: number | null;
  }>;

  const byType = new Map(rows.map((r) => [r.type, r]));
  const items = BASE_PROJECT_TYPES.map((type) => {
    const row = byType.get(type);
    return {
      type,
      medianMs: row?.median_ms ?? null,
      p90Ms: row?.p90_ms ?? null,
      sampleSize: row?.sample_size ?? 0,
      requestedSampleSize: limit,
    };
  });

  const dataUpdatedAt = rows.reduce((max, row) => Math.max(max, row.updated_at_ms ?? 0), 0) || Date.now();

  return { items, dataUpdatedAt };
}

/** Aggregate daily approved project counts and median delay over the past `days` days. */
export async function getDailyApprovalTrends(
  projectType: ProjectTypeFilter,
  days: number
): Promise<ApprovalTrendsApiResponse> {
  const sql = getDatabase();
  const isAll = projectType === 'all';
  const clampedDays = Math.max(1, Math.min(365, Math.floor(days)));

  const rows = (await sql`
    WITH bounds AS (
      SELECT
        (DATE_TRUNC('day', NOW() AT TIME ZONE 'UTC') - (${clampedDays - 1} * INTERVAL '1 day')) AS start_day,
        DATE_TRUNC('day', NOW() AT TIME ZONE 'UTC') AS end_day
    ),
    series AS (
      SELECT generate_series(start_day, end_day, INTERVAL '1 day') AS day
      FROM bounds
    ),
    daily AS (
      SELECT
        DATE_TRUNC('day', approved AT TIME ZONE 'UTC') AS day,
        COUNT(*)::int AS approved_count,
        percentile_cont(0.5) WITHIN GROUP (ORDER BY approval_delay_ms)
          FILTER (WHERE approval_delay_ms IS NOT NULL) AS median_ms,
        (EXTRACT(EPOCH FROM MAX(updated_at)) * 1000)::double precision AS updated_at_ms
      FROM project_approvals, bounds
      WHERE is_final = true
        AND approved IS NOT NULL
        AND approved >= (bounds.start_day AT TIME ZONE 'UTC')
        AND (${isAll}::boolean OR ${projectType}::text = ANY(project_types))
      GROUP BY 1
    ),
    daily_types AS (
      SELECT
        DATE_TRUNC('day', pa.approved AT TIME ZONE 'UTC') AS day,
        ptype,
        COUNT(*)::int AS cnt
      FROM project_approvals pa, bounds,
      LATERAL unnest(pa.project_types) AS ptype
      WHERE ${isAll}::boolean
        AND pa.is_final = true
        AND pa.approved IS NOT NULL
        AND pa.approved >= (bounds.start_day AT TIME ZONE 'UTC')
      GROUP BY 1, 2
    ),
    daily_types_agg AS (
      SELECT day, jsonb_object_agg(ptype, cnt) AS by_type
      FROM daily_types
      GROUP BY day
    )
    SELECT
      TO_CHAR(s.day, 'YYYY-MM-DD') AS day,
      COALESCE(d.approved_count, 0)::int AS approved_count,
      d.median_ms,
      d.updated_at_ms,
      dt.by_type
    FROM series s
    LEFT JOIN daily d ON d.day = s.day
    LEFT JOIN daily_types_agg dt ON dt.day = s.day
    ORDER BY s.day ASC
  `) as Array<{
    day: string;
    approved_count: number;
    median_ms: number | null;
    updated_at_ms: number | null;
    by_type: Record<string, number> | null;
  }>;

  const points: DailyApprovalTrendPoint[] = rows.map((row) => ({
    day: row.day,
    approvedCount: row.approved_count,
    medianMs: row.median_ms,
    ...(isAll ? { byType: row.by_type ?? {} } : {}),
  }));

  const totalApproved = points.reduce((sum, point) => sum + point.approvedCount, 0);
  const dataUpdatedAt = rows.reduce((max, row) => Math.max(max, row.updated_at_ms ?? 0), 0) || Date.now();

  return { points, totalApproved, dataUpdatedAt };
}
