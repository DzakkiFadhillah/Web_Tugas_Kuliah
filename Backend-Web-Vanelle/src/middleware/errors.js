import { isDatabaseUnavailable } from '../db/pool.js';
import { logger } from '../utils/logger.js';
export function notFound(_req, res) { res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Endpoint not found.' } }); }
export function errorHandler(error, _req, res, _next) {
  logger.error({ msg: 'Unhandled request error', error: error?.message });
  if (res.headersSent) return;
  if (isDatabaseUnavailable(error)) return res.status(503).json({ error: { code: 'DATABASE_UNAVAILABLE', message: 'Service is temporarily unavailable.' } });
  if (error?.type === 'entity.parse.failed') return res.status(400).json({ error: { code: 'INVALID_JSON', message: 'Request body must be valid JSON.' } });
  if (error?.type === 'entity.too.large') return res.status(413).json({ error: { code: 'PAYLOAD_TOO_LARGE', message: 'Request body is too large.' } });
  return res.status(500).json({ error: { code: 'INTERNAL_ERROR', message: 'An unexpected error occurred.' } });
}
