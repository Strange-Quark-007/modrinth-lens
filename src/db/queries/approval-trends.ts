import { BASE_PROJECT_TYPES } from '@/hooks/modrinth/client';
import type { ProjectTypeFilter } from '@/types/types';

import { getDatabase } from '../neon';
import type {
  ApprovalTrendsApiResponse,
  CreationVsApprovalApiResponse,
  CreationVsApprovalPoint,
  DailyApprovalTrendPoint,
  TrendGranularity,
  TrendGranularityParam,
} from '../types';

/** Resolve automatic or requested trend granularity with safe bounds for daily/weekly series. */
function resolveTrendGranularity(
  clampedDays: number | null,
  requested: TrendGranularityParam = 'auto'
): TrendGranularity {
  if (requested === 'day') {
    if (clampedDays !== null && clampedDays <= 180) {
      return 'day';
    }
    return clampedDays !== null && clampedDays <= 365 ? 'week' : 'month';
  }
  if (requested === 'week') {
    return clampedDays !== null && clampedDays <= 365 ? 'week' : 'month';
  }
  if (requested === 'month') {
    return 'month';
  }
  if (clampedDays !== null && clampedDays <= 90) {
    return 'day';
  }
  if (clampedDays !== null && clampedDays <= 365) {
    return 'week';
  }
  return 'month';
}

/** Find earliest `published` date (`YYYY-MM-DD` UTC) with full cache coverage for `projectType`. */
async function getCacheCoverageStart(
  projectType: ProjectTypeFilter,
  granularity: TrendGranularity
): Promise<{ coverageStart: string | null; coverageBucket: string | null }> {
  const sql = getDatabase();
  const isAll = projectType === 'all';
  const types = [...BASE_PROJECT_TYPES] as string[];

  const rows = (await sql`
    WITH per_type_min AS (
      SELECT MIN(published) AS min_pub
      FROM project_approvals, LATERAL unnest(${types}::text[]) AS t(ptype)
      WHERE t.ptype = ANY(project_types)
      GROUP BY t.ptype
    ),
    coverage AS (
      SELECT
        CASE
          WHEN ${isAll}::boolean THEN (SELECT MAX(min_pub) FROM per_type_min)
          ELSE (SELECT MIN(published) FROM project_approvals WHERE ${projectType}::text = ANY(project_types))
        END AS coverage_start
    )
    SELECT
      TO_CHAR(coverage_start AT TIME ZONE 'UTC', 'YYYY-MM-DD') AS coverage_start,
      TO_CHAR(DATE_TRUNC(${granularity}, coverage_start AT TIME ZONE 'UTC'), 'YYYY-MM-DD') AS coverage_bucket
    FROM coverage
  `) as Array<{ coverage_start: string | null; coverage_bucket: string | null }>;

  return {
    coverageStart: rows[0]?.coverage_start ?? null,
    coverageBucket: rows[0]?.coverage_bucket ?? null,
  };
}

/** Aggregate daily, weekly, or monthly approved project counts and median delay. */
export async function getDailyApprovalTrends(
  projectType: ProjectTypeFilter,
  days: number | null,
  requestedGranularity: TrendGranularityParam = 'auto'
): Promise<ApprovalTrendsApiResponse> {
  const sql = getDatabase();
  const isAll = projectType === 'all';
  const clampedDays = days === null ? null : Math.max(7, Math.min(730, Math.floor(days)));
  const granularity = resolveTrendGranularity(clampedDays, requestedGranularity);
  const stepInterval = granularity === 'day' ? '1 day' : granularity === 'week' ? '1 week' : '1 month';

  const [rawRows, coverage] = await Promise.all([
    sql`
    WITH bounds AS (
      SELECT
        COALESCE(
          CASE
            WHEN ${clampedDays === null}::boolean THEN (
              SELECT DATE_TRUNC('month', MIN(approved) AT TIME ZONE 'UTC')
              FROM project_approvals
              WHERE is_final = true
                AND approved IS NOT NULL
                AND (${isAll}::boolean OR ${projectType}::text = ANY(project_types))
            )
            ELSE DATE_TRUNC(${granularity}, (NOW() AT TIME ZONE 'UTC') - (${(clampedDays ?? 30) - 1} * INTERVAL '1 day'))
          END,
          DATE_TRUNC(${granularity}, NOW() AT TIME ZONE 'UTC')
        ) AS start_bucket,
        DATE_TRUNC(${granularity}, NOW() AT TIME ZONE 'UTC') AS end_bucket
    ),
    series AS (
      SELECT generate_series(
        start_bucket,
        end_bucket,
        ${stepInterval}::interval
      ) AS day
      FROM bounds
    ),
    daily AS (
      SELECT
        DATE_TRUNC(${granularity}, approved AT TIME ZONE 'UTC') AS day,
        COUNT(*)::int AS approved_count,
        percentile_cont(0.5) WITHIN GROUP (ORDER BY approval_delay_ms)
          FILTER (WHERE approval_delay_ms IS NOT NULL) AS median_ms,
        (EXTRACT(EPOCH FROM MAX(updated_at)) * 1000)::double precision AS updated_at_ms
      FROM project_approvals, bounds
      WHERE is_final = true
        AND approved IS NOT NULL
        AND approved >= (bounds.start_bucket AT TIME ZONE 'UTC')
        AND (${isAll}::boolean OR ${projectType}::text = ANY(project_types))
      GROUP BY 1
    ),
    daily_types AS (
      SELECT
        DATE_TRUNC(${granularity}, pa.approved AT TIME ZONE 'UTC') AS day,
        ptype,
        COUNT(*)::int AS cnt
      FROM project_approvals pa, bounds,
      LATERAL unnest(pa.project_types) AS ptype
      WHERE ${isAll}::boolean
        AND pa.is_final = true
        AND pa.approved IS NOT NULL
        AND pa.approved >= (bounds.start_bucket AT TIME ZONE 'UTC')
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
  `,
    getCacheCoverageStart(projectType, granularity),
  ]);

  const rows = rawRows as Array<{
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

  return {
    points,
    granularity,
    coverageStart: coverage.coverageStart,
    coverageBucket: coverage.coverageBucket,
    totalApproved,
    dataUpdatedAt,
  };
}

/** Compare daily, weekly, or monthly project creations vs approvals. */
export async function getCreationVsApproval(
  projectType: ProjectTypeFilter,
  days: number | null,
  requestedGranularity: TrendGranularityParam = 'auto'
): Promise<CreationVsApprovalApiResponse> {
  const sql = getDatabase();
  const isAll = projectType === 'all';
  const clampedDays = days === null ? null : Math.max(7, Math.min(730, Math.floor(days)));
  const granularity = resolveTrendGranularity(clampedDays, requestedGranularity);
  const stepInterval = granularity === 'day' ? '1 day' : granularity === 'week' ? '1 week' : '1 month';
  const types = [...BASE_PROJECT_TYPES] as string[];

  const rows = (await sql`
    WITH bounds AS (
      SELECT
        COALESCE(
          CASE
            WHEN ${clampedDays === null}::boolean THEN (
              SELECT DATE_TRUNC('month', LEAST(MIN(published), MIN(approved)) AT TIME ZONE 'UTC')
              FROM project_approvals
              WHERE (${isAll}::boolean OR ${projectType}::text = ANY(project_types))
            )
            ELSE DATE_TRUNC(${granularity}, (NOW() AT TIME ZONE 'UTC') - (${(clampedDays ?? 30) - 1} * INTERVAL '1 day'))
          END,
          DATE_TRUNC(${granularity}, NOW() AT TIME ZONE 'UTC')
        ) AS start_bucket,
        DATE_TRUNC(${granularity}, NOW() AT TIME ZONE 'UTC') AS end_bucket
    ),
    series AS (
      SELECT generate_series(
        start_bucket,
        end_bucket,
        ${stepInterval}::interval
      ) AS bucket
      FROM bounds
    ),
    created_buckets AS (
      SELECT
        DATE_TRUNC(${granularity}, published AT TIME ZONE 'UTC') AS bucket,
        COUNT(*)::int AS created_count,
        (EXTRACT(EPOCH FROM MAX(updated_at)) * 1000)::double precision AS updated_at_ms
      FROM project_approvals, bounds
      WHERE published >= (bounds.start_bucket AT TIME ZONE 'UTC')
        AND (${isAll}::boolean OR ${projectType}::text = ANY(project_types))
      GROUP BY 1
    ),
    approved_buckets AS (
      SELECT
        DATE_TRUNC(${granularity}, approved AT TIME ZONE 'UTC') AS bucket,
        COUNT(*)::int AS approved_count
      FROM project_approvals, bounds
      WHERE is_final = true
        AND approved IS NOT NULL
        AND approved >= (bounds.start_bucket AT TIME ZONE 'UTC')
        AND (${isAll}::boolean OR ${projectType}::text = ANY(project_types))
      GROUP BY 1
    ),
    per_type_min AS (
      SELECT MIN(published) AS min_pub
      FROM project_approvals, LATERAL unnest(${types}::text[]) AS t(ptype)
      WHERE t.ptype = ANY(project_types)
      GROUP BY t.ptype
    ),
    coverage AS (
      SELECT
        CASE
          WHEN ${isAll}::boolean THEN (SELECT MAX(min_pub) FROM per_type_min)
          ELSE (SELECT MIN(published) FROM project_approvals WHERE ${projectType}::text = ANY(project_types))
        END AS coverage_start
    )
    SELECT json_build_object(
      'coverage_start', (SELECT TO_CHAR(coverage_start AT TIME ZONE 'UTC', 'YYYY-MM-DD') FROM coverage),
      'coverage_bucket', (SELECT TO_CHAR(DATE_TRUNC(${granularity}, coverage_start AT TIME ZONE 'UTC'), 'YYYY-MM-DD') FROM coverage),
      'points', COALESCE((
        SELECT json_agg(
          json_build_object(
            'date', TO_CHAR(s.bucket, 'YYYY-MM-DD'),
            'createdCount', COALESCE(c.created_count, 0),
            'approvedCount', COALESCE(a.approved_count, 0),
            'updatedAtMs', c.updated_at_ms
          )
          ORDER BY s.bucket ASC
        )
        FROM series s
        LEFT JOIN created_buckets c ON c.bucket = s.bucket
        LEFT JOIN approved_buckets a ON a.bucket = s.bucket
      ), '[]'::json)
    ) AS payload
  `) as Array<{
    payload: {
      coverage_start: string | null;
      coverage_bucket: string | null;
      points: Array<CreationVsApprovalPoint & { updatedAtMs?: number | null }>;
    };
  }>;

  const payload = rows[0]?.payload;
  const rawPoints = payload?.points ?? [];
  const points: CreationVsApprovalPoint[] = rawPoints.map(({ date, createdCount, approvedCount }) => ({
    date,
    createdCount,
    approvedCount,
  }));

  const totalCreated = points.reduce((sum, p) => sum + p.createdCount, 0);
  const totalApproved = points.reduce((sum, p) => sum + p.approvedCount, 0);
  const dataUpdatedAt = rawPoints.reduce((max, p) => Math.max(max, p.updatedAtMs ?? 0), 0) || Date.now();

  return {
    points,
    granularity,
    coverageStart: payload?.coverage_start ?? null,
    coverageBucket: payload?.coverage_bucket ?? null,
    totalCreated,
    totalApproved,
    dataUpdatedAt,
  };
}
