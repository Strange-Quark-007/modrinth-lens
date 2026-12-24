import { NextResponse } from 'next/server';

import { getPublicationTimesMetrics } from '@/db/queries/approval-distributions';
import { INSIGHTS_CACHE_HEADERS, parseProjectTypeFilter, parseSampleLimit, parseWindowDays } from '@/db/utils';

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const projectType = parseProjectTypeFilter(searchParams.get('type'));
  const limit = parseSampleLimit(searchParams.get('limit'), 500);
  const windowDays = parseWindowDays(searchParams.get('days'));

  try {
    const data = await getPublicationTimesMetrics(projectType, limit, windowDays);
    return NextResponse.json(data, { headers: INSIGHTS_CACHE_HEADERS });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Failed to load publication times';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
