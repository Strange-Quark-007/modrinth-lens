/** Sample sizes offered by publication-time charts. */
export const PUBLICATION_SAMPLE_SIZES = [50, 100, 200, 500] as const;
/** Sample sizes offered by approval-delay charts. */
export const APPROVAL_DELAY_SAMPLE_SIZES = [50, 100] as const;

/** Display colors and labels for publication delay buckets. */
export const BUCKET_META = [
  { key: 'under1d', fill: '#10b981', labelKey: 'insights.publication.bucket.under1d' },
  { key: 'oneTo7d', fill: '#0ea5e9', labelKey: 'insights.publication.bucket.oneTo7d' },
  { key: 'sevenTo30d', fill: '#8b5cf6', labelKey: 'insights.publication.bucket.sevenTo30d' },
  { key: 'thirtyTo90d', fill: '#f59e0b', labelKey: 'insights.publication.bucket.thirtyTo90d' },
  { key: 'ninetyTo180d', fill: '#f97316', labelKey: 'insights.publication.bucket.ninetyTo180d' },
  { key: 'over180d', fill: '#f43f5e', labelKey: 'insights.publication.bucket.over180d' },
] as const;
