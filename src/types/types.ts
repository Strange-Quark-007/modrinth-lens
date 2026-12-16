import type { LatestReleaseInfo } from '@/lib/version-support';
import type { Project, ProjectResult, SearchProjectsData } from '@/types/modrinth';

export type BaseProjectType = 'mod' | 'modpack' | 'resourcepack' | 'shader' | 'plugin' | 'datapack';
export type ProjectTypeFilter = 'all' | BaseProjectType;
export type ProjectEnvironmentFilter = 'all' | 'client' | 'server' | 'client-only' | 'server-only';
export type OpenSourceFilter = 'all' | 'open' | 'closed';
export type SearchSortIndex = NonNullable<NonNullable<SearchProjectsData['query']>['index']>;

export interface ModrinthOrganization {
  id: string;
  slug: string;
  name: string;
  icon_url?: string | null;
}

export type ProjectResultWithOrganization = ProjectResult & {
  organization?: string | null;
  organization_id?: string | null;
};

export interface ModrinthSearchParams {
  query: string;
  projectType: ProjectTypeFilter;
  index: SearchSortIndex;
  offset: number;
  limit: number;
  loader?: string | null;
  gameVersion?: string | null;
  environment?: ProjectEnvironmentFilter;
  openSource?: OpenSourceFilter;
  facets?: string[][];
}

export interface PublicationTrackerItem {
  hit: ProjectResult;
  project: Project | undefined;
  approvalDelayMs: number | null;
}

export interface PublicationDelayBuckets {
  under1d: number;
  oneTo7d: number;
  sevenTo30d: number;
  thirtyTo90d: number;
  ninetyTo180d: number;
  over180d: number;
}

export interface ProjectTypeCountItem {
  type: BaseProjectType;
  count: number | null;
  sharePercent: number | null;
  isLoading: boolean;
}

export interface ProjectTypeApprovalDelayItem {
  type: BaseProjectType;
  medianMs: number | null;
  p90Ms: number | null;
  sampleSize: number;
  requestedSampleSize: number;
  isLoading: boolean;
}

export type LoaderProjectType = 'mod' | 'modpack' | 'plugin' | 'shader';

export interface LoaderCountItem {
  loader: string;
  count: number | null;
  sharePercent: number | null;
  isLoading: boolean;
}

export interface RecentVersionSupportItem {
  release: LatestReleaseInfo;
  supportedCount: number | null;
  totalCount: number | null;
  percent: number | null;
  isLoading: boolean;
  isError: boolean;
}

export interface TopProjectShare {
  id: string;
  title: string;
  downloads: number;
  sharePercent: number;
}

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
