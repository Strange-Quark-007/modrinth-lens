import { NextResponse } from 'next/server';

import { getDailyApprovalTrends } from '@/db/queries/approval-trends';
import { INSIGHTS_CACHE_HEADERS, parseProjectTypeFilter, parseSampleLimit, parseTrendGranularity } from '@/db/utils';

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const projectType = parseProjectTypeFilter(searchParams.get('type'));
  const rawDays = searchParams.get('days');
  const days = rawDays === 'all' ? null : parseSampleLimit(rawDays, 30, 730);
  const granularity = parseTrendGranularity(searchParams.get('granularity'));

  try {
    const data = await getDailyApprovalTrends(projectType, days, granularity);
    return NextResponse.json(data, { headers: INSIGHTS_CACHE_HEADERS });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Failed to load approval trends';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
