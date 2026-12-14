import pg from 'pg';
import { env } from '../config/env.js';
const { Pool } = pg;
let pool;
let testPool;
export function getPool() {
  if (testPool) return testPool;
  if (!env.DATABASE_URL) return null;
  if (!pool) pool = new Pool({ connectionString: env.DATABASE_URL, max: 10, idleTimeoutMillis: 30_000, connectionTimeoutMillis: 5_000, ssl: env.NODE_ENV === 'production' ? { rejectUnauthorized: true } : undefined });
  return pool;
}
export function setPoolForTests(value) { testPool = value; }
export function resetPoolForTests() { testPool = undefined; }
export async function query(text, values = []) {
  const active = getPool();
  if (!active) throw Object.assign(new Error('Database is not configured'), { code: 'DB_UNAVAILABLE' });
  return active.query(text, values);
}
export async function withTransaction(callback) {
  const active = getPool();
  if (!active) throw Object.assign(new Error('Database is not configured'), { code: 'DB_UNAVAILABLE' });
  const client = typeof active.connect === 'function' ? await active.connect() : active;
  try {
    await client.query('BEGIN');
    const result = await callback(client);
    await client.query('COMMIT');
    return result;
  } catch (error) {
    try { await client.query('ROLLBACK'); } catch { /* retain the original error */ }
    throw error;
  } finally {
    if (client !== active && typeof client.release === 'function') client.release();
  }
}
export function isDatabaseUnavailable(error) {
  const code = error?.code;
  return code === 'DB_UNAVAILABLE' || code?.startsWith('08') || ['ECONNREFUSED','ETIMEDOUT','ENOTFOUND','ENETUNREACH','EAI_AGAIN','ECONNRESET','57P01','57P02','57P03','57P04','53300'].includes(code);
}
