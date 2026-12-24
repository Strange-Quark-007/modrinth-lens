import { NextResponse } from 'next/server';

import { getApprovalDelayByType } from '@/db/queries/approval-distributions';
import { INSIGHTS_CACHE_HEADERS, parseSampleLimit, parseWindowDays } from '@/db/utils';

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const limit = parseSampleLimit(searchParams.get('limit'), 500);
  const windowDays = parseWindowDays(searchParams.get('days'));

  try {
    const data = await getApprovalDelayByType(limit, windowDays);
    return NextResponse.json(data, { headers: INSIGHTS_CACHE_HEADERS });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Failed to load approval delay by type';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
