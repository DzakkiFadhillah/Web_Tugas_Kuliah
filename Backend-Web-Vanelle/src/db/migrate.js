import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { getPool } from './pool.js';
import { logger } from '../utils/logger.js';

const migrationDir = fileURLToPath(new URL('../../migrations/', import.meta.url));
const migrations = ['0001_initial.sql', '0002_accounts_normalized_items_rls.sql', '0003_account_contract.sql'];
export async function migrate(pool = getPool()) {
  if (!pool) throw new Error('DATABASE_URL is required to run migrations.');
  await pool.query(`CREATE TABLE IF NOT EXISTS vanelle_schema_migrations (name text PRIMARY KEY, applied_at timestamptz NOT NULL DEFAULT now())`);
  await pool.query('ALTER TABLE vanelle_schema_migrations ENABLE ROW LEVEL SECURITY');
  for (const name of migrations) {
    const exists = await pool.query('SELECT 1 FROM vanelle_schema_migrations WHERE name = $1', [name]);
    if (exists.rowCount) continue;
    const sql = await readFile(path.join(migrationDir, name), 'utf8');
    const client = typeof pool.connect === 'function' ? await pool.connect() : pool;
    try {
      await client.query('BEGIN');
      await client.query(sql);
      await client.query('INSERT INTO vanelle_schema_migrations(name) VALUES ($1) ON CONFLICT DO NOTHING', [name]);
      await client.query('COMMIT');
    } catch (error) {
      try { await client.query('ROLLBACK'); } catch { /* preserve original migration failure */ }
      throw error;
    } finally { if (client !== pool && typeof client.release === 'function') client.release(); }
  }
  return migrations;
}
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  migrate().then(names => { logger.info({ msg: 'Migrations verified', count: names.length }); return getPool()?.end(); }).catch(error => { logger.error({ msg: 'Migration failed', error: error.message }); process.exitCode = 1; });
}
