import { NextResponse } from 'next/server';

import { getDailyApprovalTrends } from '@/db/approvals-queries';
import { INSIGHTS_CACHE_HEADERS, parseProjectTypeFilter, parseSampleLimit } from '@/db/utils';

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const projectType = parseProjectTypeFilter(searchParams.get('type'));
  const days = parseSampleLimit(searchParams.get('days'), 30, 365);

  try {
    const data = await getDailyApprovalTrends(projectType, days);
    return NextResponse.json(data, { headers: INSIGHTS_CACHE_HEADERS });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Failed to load approval trends';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
