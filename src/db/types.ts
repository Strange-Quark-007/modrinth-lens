export interface ApprovalUpsertRow {
  project_id: string;
  slug: string;
  title: string;
  project_type: string;
  project_types: string[];
  published: string;
  queued: string | null;
  earliest_version_published: string | null;
  approved: string | null;
  approval_delay_ms: number | null;
  is_final: boolean;
}

export interface SyncApprovalsOptions {
  /** Number of newest search pages (100/page) to scan globally. */
  globalPages?: number;
  /** Number of newest search pages (100/page) to scan per project type. */
  perTypePages?: number;
  /** Starting search page index (0-based, 100/page) to skip already-seeded pages. */
  startPage?: number;
  /** Delay in ms between Modrinth API requests. */
  delayMs?: number;
  /** Run `CREATE TABLE/INDEX IF NOT EXISTS` before syncing. */
  ensureSchema?: boolean;
}

export interface SyncApprovalsResult {
  scannedHits: number;
  skippedFinal: number;
  recheckedPending: number;
  upserted: number;
}

export interface PublicationSummaryProject {
  project_id: string;
  slug: string;
  title: string;
  approval_delay_ms: number;
}

export interface BucketProjectRow extends PublicationSummaryProject {
  project_type: string;
  project_types: string[];
  approved: string | null;
}

export interface PublicationTimesApiResponse {
  medianMs: number | null;
  p90Ms: number | null;
  minMs: number | null;
  maxMs: number | null;
  minItem: PublicationSummaryProject | null;
  maxItem: PublicationSummaryProject | null;
  buckets: {
    under1d: number;
    oneTo7d: number;
    sevenTo30d: number;
    thirtyTo90d: number;
    ninetyTo180d: number;
    over180d: number;
  };
  bucketTypeCounts: Record<string, Record<string, number>>;
  sampleSize: number;
  requestedSampleSize: number;
  dataUpdatedAt: number;
}

export interface BucketProjectsApiResponse {
  items: BucketProjectRow[];
}

export interface ApprovalDelayTypeRow {
  type: string;
  medianMs: number | null;
  p90Ms: number | null;
  sampleSize: number;
  requestedSampleSize: number;
}

export interface ApprovalDelayApiResponse {
  items: ApprovalDelayTypeRow[];
  dataUpdatedAt: number;
}

export interface DailyApprovalTrendPoint {
  day: string;
  approvedCount: number;
  medianMs: number | null;
  byType?: Record<string, number>;
}

export type TrendGranularity = 'day' | 'week' | 'month';
export type TrendGranularityParam = 'auto' | TrendGranularity;

export interface ApprovalTrendsApiResponse {
  points: DailyApprovalTrendPoint[];
  granularity: TrendGranularity;
  coverageStart: string | null;
  coverageBucket: string | null;
  totalApproved: number;
  dataUpdatedAt: number;
}

export interface CreationVsApprovalPoint {
  date: string;
  createdCount: number;
  approvedCount: number;
}

export interface CreationVsApprovalApiResponse {
  points: CreationVsApprovalPoint[];
  granularity: TrendGranularity;
  coverageStart: string | null;
  coverageBucket: string | null;
  totalCreated: number;
  totalApproved: number;
  dataUpdatedAt: number;
}
