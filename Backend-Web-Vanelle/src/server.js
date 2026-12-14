import app from './app.js';
import { env } from './config/env.js';
import { getPool } from './db/pool.js';
import { logger } from './utils/logger.js';

const server = app.listen(env.PORT, () => logger.info({ msg: 'Vanelle API listening', port: env.PORT }));
function shutdown(signal) {
  logger.info({ msg: 'Shutting down', signal });
  server.close(async () => { const pool = getPool(); if (pool && typeof pool.end === 'function') await pool.end(); process.exit(0); });
  setTimeout(() => process.exit(1), 10_000).unref();
}
process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));
