import { NextResponse } from 'next/server';

import { getBucketProjects } from '@/db/queries/approval-distributions';
import { INSIGHTS_CACHE_HEADERS, parseProjectTypeFilter, parseSampleLimit, parseWindowDays } from '@/db/utils';
import type { PublicationDelayBuckets } from '@/types/types';

const VALID_BUCKETS = new Set<keyof PublicationDelayBuckets>([
  'under1d',
  'oneTo7d',
  'sevenTo30d',
  'thirtyTo90d',
  'ninetyTo180d',
  'over180d',
]);

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const projectType = parseProjectTypeFilter(searchParams.get('type'));
  const limit = parseSampleLimit(searchParams.get('limit'), 500);
  const windowDays = parseWindowDays(searchParams.get('days'));
  const bucket = searchParams.get('bucket') as keyof PublicationDelayBuckets | null;

  if (!bucket || !VALID_BUCKETS.has(bucket)) {
    return NextResponse.json({ error: 'Invalid bucket parameter' }, { status: 400 });
  }

  try {
    const items = await getBucketProjects(projectType, limit, bucket, windowDays);
    return NextResponse.json({ items }, { headers: INSIGHTS_CACHE_HEADERS });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Failed to load bucket projects';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
