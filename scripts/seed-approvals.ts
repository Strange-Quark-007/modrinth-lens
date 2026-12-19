import { syncRecentApprovals } from '@/db/approvals-sync';

const startPage = Number(process.env.SEED_START_PAGE ?? 0);

const SEED_CONFIG = {
  startPage,
  perTypePages: Number(process.env.SEED_PER_TYPE_PAGES ?? 5),
  globalPages: Number(process.env.SEED_GLOBAL_PAGES ?? (startPage === 0 ? 5 : 0)),
  delayMs: Number(process.env.SEED_DELAY_MS ?? 250),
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
