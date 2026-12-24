import type { ModrinthSearchParams } from '@/types/types';

type KeyPart = string | number | boolean | object;

const ROOT = 'modrinth';
const COUNT = 'count';
const PROJECT_TYPE = 'project-type';
const ACTIVITY = 'activity';
const CREATION = 'creation';
const LOADER_CREATION = 'loader-creation';
const LOADER_COMBINATIONS = 'loader-combinations';
const VERSION_SUPPORT = 'version-support';
const VERSION_SUPPORT_ACTIVE = `${VERSION_SUPPORT}-active`;

function key(...parts: KeyPart[]): readonly unknown[] {
  return [ROOT, ...parts];
}

function countKey(...parts: KeyPart[]): readonly unknown[] {
  return key(COUNT, ...parts);
}

/** Central registry of TanStack Query keys for Modrinth data and client-time buckets. */
export const modrinthKeys = {
  statistics: () => key('statistics'),
  gameVersions: () => key('game-versions'),
  loaderTags: () => key('loader-tags'),
  categoryTags: () => key('category-tags'),

  search: (params: ModrinthSearchParams) => key('search', params),
  downloadTierProjects: (type: string, tier: string) => key('download-tier-projects', type, tier),
  projects: (ids: string[]) => key('projects', ids),
  earliestVersions: (ids: string[]) => key('earliest-versions', ids),
  publicationTimes: (type: string, limit: number, days: number | 'all') => key('publication-times', type, limit, days),
  publicationBucket: (type: string, limit: number, days: number | 'all', bucket: string) =>
    key('publication-bucket', type, limit, days, bucket),
  approvalDelay: (limit: number, days: number | 'all') => key('approval-delay', limit, days),
  approvalTrends: (type: string, days: number | 'all', granularity = 'auto') =>
    key('approval-trends', type, days, granularity),
  creationVsApproval: (type: string, days: number | 'all', granularity = 'auto') =>
    key('creation-vs-approval', type, days, granularity),

  project: (idOrSlug: string) => key('project', idOrSlug),
  organization: (idOrSlug: string) => key('organization', idOrSlug),
  projectMembers: (idOrSlug: string) => key('project-members', idOrSlug),
  projectVersions: (idOrSlug: string) => key('project-versions', idOrSlug),

  user: (idOrUsername: string) => key('user', idOrUsername),
  userProjects: (idOrUsername: string) => key('user-projects', idOrUsername),

  clientNow: () => ['client-now'] as const,
  clientNowHourly: () => ['client-now-hourly'] as const,

  hourlyBucket: (offsetSeconds: number) => key('hourly-bucket', offsetSeconds),
  lifecycleBuckets: () => key('lifecycle-buckets'),
  activityBuckets: () => key('activity-buckets'),
  activityBucketProjects: (type: string, bucket: string) => key('activity-bucket-projects', type, bucket),
  currentUtc: () => key('current-utc-ym'),
  loaderCombinations: (type: string, since: number) => key(LOADER_COMBINATIONS, type, since),

  count: {
    total: () => countKey('total'),
    projectType: (type: string) => countKey(PROJECT_TYPE, type),
    loader: (type: string, loader: string) => countKey('loader', type, loader),
    loaderCreation: (type: string, period: string, loader: string) => countKey(LOADER_CREATION, type, period, loader),
    activity: (type: string, bucket: string, since: number) => countKey(ACTIVITY, type, bucket, since),
    downloadTier: (type: string, tier: string) => countKey('download-tier', type, tier),
    creation: (type: string, period: string) => countKey(CREATION, type, period),
    weekly: (since: number) => countKey('weekly', since),
    prevWeek: (since: number, until: number) => countKey('prev-week', since, until),
    monthly: (since: number) => countKey('monthly', since),
    activeYear: (since: number) => countKey('active-1y', since),
    updated30d: (since: number) => countKey('updated-30d', since),
    latestSupport: (series: string, versions: string[]) => countKey('latest-support', series, versions),
  },

  versionSupport: {
    supported: (type: string, series: string, versions: string[]) =>
      key(VERSION_SUPPORT, type, 'supported', series, versions),
    total: (type: string) => key(VERSION_SUPPORT, type, 'total'),
    activeTotal: (type: string, since: number) => key(VERSION_SUPPORT_ACTIVE, type, 'total', since),
    activeSupported: (type: string, since: number, series: string, versions: string[]) =>
      key(VERSION_SUPPORT_ACTIVE, type, 'supported', since, series, versions),
  },
};
