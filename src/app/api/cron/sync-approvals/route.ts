import { NextResponse } from 'next/server';

import { runBackfillStep, syncRecentApprovals } from '@/db/approvals-sync';

export async function POST(request: Request) {
  const cronSecret = process.env.CRON_SECRET;
  if (!cronSecret) {
    return NextResponse.json({ error: 'CRON_SECRET is not configured' }, { status: 500 });
  }

  const authHeader = request.headers.get('authorization');
  if (authHeader !== `Bearer ${cronSecret}`) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const recent = await syncRecentApprovals({
      globalPages: 1,
      perTypePages: 1,
      delayMs: 100,
    });
    const backfill = await runBackfillStep({
      maxPagesPerType: 20,
      delayMs: 100,
    });
    return NextResponse.json({ ok: true, recent, backfill });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Sync failed';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
