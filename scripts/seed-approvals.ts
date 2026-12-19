import { syncRecentApprovals } from '@/db/approvals-sync';

// Adjust `startPage` / `perTypePages` when running deeper manual backfills.
const SEED_CONFIG = {
  startPage: 0,
  perTypePages: 5,
  globalPages: 5,
  delayMs: 250,
} as const;

async function main() {
  console.log('Seeding Modrinth approvals...', SEED_CONFIG);

  const result = await syncRecentApprovals({
    ensureSchema: true,
    ...SEED_CONFIG,
  });

  console.log('Seed complete:', result);
}

main().catch((error) => {
  console.error('Seed failed:', error);
  process.exit(1);
});
