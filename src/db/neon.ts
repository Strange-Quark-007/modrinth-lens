import { neon } from '@neondatabase/serverless';

export function getDatabase() {
  const databaseUrl = process.env.DATABASE_URL;
  if (!databaseUrl) {
    throw new Error('DATABASE_URL environment variable is not set.');
  }
  return neon(databaseUrl);
}

export async function approvalsSchema() {
  const sql = getDatabase();

  await sql`
    CREATE TABLE IF NOT EXISTS project_approvals (
      project_id TEXT PRIMARY KEY,
      slug TEXT NOT NULL,
      title TEXT NOT NULL,
      project_type TEXT NOT NULL,
      project_types TEXT[] NOT NULL,
      published TIMESTAMPTZ NOT NULL,
      queued TIMESTAMPTZ,
      earliest_version_published TIMESTAMPTZ,
      approved TIMESTAMPTZ,
      approval_delay_ms BIGINT,
      is_final BOOLEAN NOT NULL DEFAULT false,
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `;

  await sql`
    CREATE INDEX IF NOT EXISTS idx_project_approvals_approved_final
    ON project_approvals (approved DESC)
    WHERE is_final = true AND approval_delay_ms IS NOT NULL
  `;

  await sql`
    CREATE INDEX IF NOT EXISTS idx_project_approvals_types
    ON project_approvals USING GIN (project_types)
  `;

  await sql`
    CREATE INDEX IF NOT EXISTS idx_project_approvals_pending_updated
    ON project_approvals (updated_at)
    WHERE is_final = false
  `;

  await sql`
    CREATE TABLE IF NOT EXISTS sync_cursors (
      key TEXT PRIMARY KEY,
      value INTEGER NOT NULL DEFAULT 0,
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `;
}
