import { syncRecentApprovals } from '@/db/approvals-sync';

async function main() {
  console.log('Ensuring schema and seeding newest Modrinth approval timelines...');

  const result = await syncRecentApprovals({
    ensureSchema: true,
    globalPages: 5,
    perTypePages: 5,
    delayMs: 250,
  });

  console.log('Seed complete:', result);
}

main().catch((error) => {
  console.error('Seed failed:', error);
  process.exit(1);
});
