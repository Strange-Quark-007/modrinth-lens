import type { LatestReleaseInfo } from '@/lib/version-support';
import type { Project, ProjectResult, SearchProjectsData } from '@/types/modrinth';

/** Downloadable Modrinth project types included in catalog aggregates. */
export type BaseProjectType = 'mod' | 'modpack' | 'resourcepack' | 'shader' | 'plugin' | 'datapack';

/** Project type filter including the `all` option. */
export type ProjectTypeFilter = 'all' | BaseProjectType;

/** Client/server environment filter options. */
export type ProjectEnvironmentFilter = 'all' | 'client' | 'server' | 'client-only' | 'server-only';

/** Open-source license filter options. */
export type OpenSourceFilter = 'all' | 'open' | 'closed';

/** Sort index supported by Modrinth project search. */
export type SearchSortIndex = NonNullable<NonNullable<SearchProjectsData['query']>['index']>;

/** Minimal organization record returned by Modrinth. */
export interface ModrinthOrganization {
  id: string;
  slug: string;
  name: string;
  icon_url?: string | null;
}

/** Search hit enriched with organization metadata when available. */
export type ProjectResultWithOrganization = ProjectResult & {
  organization?: string | null;
  organization_id?: string | null;
};

/** Parameters for a Modrinth `/v2/search` request. */
export interface ModrinthSearchParams {
  query: string;
  projectType: ProjectTypeFilter;
  index: SearchSortIndex;
  offset: number;
  limit: number;
  loader?: string | null;
  categories?: string[];
  excludeCategories?: string[];
  gameVersions?: string[];
  environment?: ProjectEnvironmentFilter;
  openSource?: OpenSourceFilter;
  facets?: string[][];
}

/** One sampled project with its computed approval delay. */
export interface PublicationTrackerItem {
  hit: ProjectResult;
  project: Project | undefined;
  approvalDelayMs: number | null;
}

/** Counts of sampled projects grouped by approval-delay bucket. */
export interface PublicationDelayBuckets {
  under1d: number;
  oneTo7d: number;
  sevenTo30d: number;
  thirtyTo90d: number;
  ninetyTo180d: number;
  over180d: number;
}

/** Project count and catalog share for one project type. */
export interface ProjectTypeCountItem {
  type: BaseProjectType;
  count: number | null;
  sharePercent: number | null;
  isLoading: boolean;
}

/** Approval-delay statistics for one project type. */
export interface ProjectTypeApprovalDelayItem {
  type: BaseProjectType;
  medianMs: number | null;
  p90Ms: number | null;
  sampleSize: number;
  requestedSampleSize: number;
  isLoading: boolean;
}

/** Project types that expose meaningful loader breakdowns. */
export type LoaderProjectType = 'mod' | 'modpack' | 'plugin' | 'shader';

/** Project count and share for one loader or category. */
export interface LoaderCountItem {
  loader: string;
  count: number | null;
  sharePercent: number | null;
  isLoading: boolean;
}

/** Version-support metrics for one recent release series. */
export interface RecentVersionSupportItem {
  release: LatestReleaseInfo;
  supportedCount: number | null;
  totalCount: number | null;
  percent: number | null;
  isLoading: boolean;
  isError: boolean;
}

/** Download count and portfolio share for one top project. */
export interface TopProjectShare {
  id: string;
  title: string;
  downloads: number;
  sharePercent: number;
}

/** Aggregate portfolio statistics for a Modrinth author. */
export interface UserPortfolioStats {
  totalProjects: number;
  totalDownloads: number;
  totalVersions: number;
  avgDownloads: number;
  topProjects: TopProjectShare[];
  topSharePercent: number | null;
  activeCount: number;
  inactiveCount: number;
  archivedCount: number;
  activePercent: number | null;
  lastUpdatedAt: string | null;
  typeCounts: Record<string, number>;
}
