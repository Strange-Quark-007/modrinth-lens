import { NextResponse } from 'next/server';

import { getPublicationTimesMetrics } from '@/db/approvals-queries';
import { INSIGHTS_CACHE_HEADERS, parseProjectTypeFilter, parseSampleLimit } from '@/db/utils';

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const projectType = parseProjectTypeFilter(searchParams.get('type'));
  const limit = parseSampleLimit(searchParams.get('limit'), 50);

  try {
    const data = await getPublicationTimesMetrics(projectType, limit);
    return NextResponse.json(data, { headers: INSIGHTS_CACHE_HEADERS });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Failed to load publication times';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
