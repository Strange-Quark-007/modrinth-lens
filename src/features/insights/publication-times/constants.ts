import { CHART_PALETTE } from '@/constants/constants';

/** Sample sizes offered by publication-time charts. */
export const PUBLICATION_SAMPLE_SIZES = [50, 100, 200, 500] as const;
/** Sample sizes offered by approval-delay charts. */
export const APPROVAL_DELAY_SAMPLE_SIZES = [50, 100] as const;

/** Display colors and labels for publication delay buckets. */
export const BUCKET_META = [
  { key: 'under1d', fill: CHART_PALETTE.emerald, labelKey: 'insights.publication.bucket.under1d' },
  { key: 'oneTo7d', fill: CHART_PALETTE.sky, labelKey: 'insights.publication.bucket.oneTo7d' },
  { key: 'sevenTo30d', fill: CHART_PALETTE.violet, labelKey: 'insights.publication.bucket.sevenTo30d' },
  { key: 'thirtyTo90d', fill: CHART_PALETTE.amber, labelKey: 'insights.publication.bucket.thirtyTo90d' },
  { key: 'ninetyTo180d', fill: CHART_PALETTE.orange, labelKey: 'insights.publication.bucket.ninetyTo180d' },
  { key: 'over180d', fill: CHART_PALETTE.rose, labelKey: 'insights.publication.bucket.over180d' },
] as const;
