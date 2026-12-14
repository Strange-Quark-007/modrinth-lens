import { BASE_PROJECT_TYPES } from '@/hooks/modrinth/client';
import type { ProjectTypeFilter } from '@/types/types';

export const TYPE_OPTIONS: ProjectTypeFilter[] = ['all', ...BASE_PROJECT_TYPES];
export const SAMPLE_SIZES = [50, 100] as const;

export type DistributionMetric = 'upload' | 'submission';

export const BUCKET_META = [
  { key: 'under1d', fill: '#10b981', labelKey: 'insights.publication.bucket.under1d' },
  { key: 'oneTo7d', fill: '#0ea5e9', labelKey: 'insights.publication.bucket.oneTo7d' },
  { key: 'sevenTo30d', fill: '#8b5cf6', labelKey: 'insights.publication.bucket.sevenTo30d' },
  { key: 'thirtyTo90d', fill: '#f59e0b', labelKey: 'insights.publication.bucket.thirtyTo90d' },
  { key: 'ninetyTo180d', fill: '#f97316', labelKey: 'insights.publication.bucket.ninetyTo180d' },
  { key: 'over180d', fill: '#f43f5e', labelKey: 'insights.publication.bucket.over180d' },
] as const;
