import { createHash } from 'node:crypto';
import { query, isDatabaseUnavailable } from '../db/pool.js';
export const SESSION_COOKIE = 'vanelle_session';
export const hashToken = token => createHash('sha256').update(token).digest('hex');
export async function optionalAuth(req, _res, next) {
  const token = req.cookies?.[SESSION_COOKIE];
  if (!token) { req.user = null; return next(); }
  try {
    const result = await query(`SELECT u.id, u.name, u.email FROM vanelle_sessions s JOIN vanelle_users u ON u.id = s.user_id WHERE s.token_hash = $1 AND s.expires_at > now() LIMIT 1`, [hashToken(token)]);
    req.user = result.rows[0] ?? null;
    return next();
  } catch (error) { return next(error); }
}
export function requireAuth(req, res, next) {
  if (!req.user) return res.status(401).json({ error: { code: 'UNAUTHENTICATED', message: 'Please sign in to continue.' } });
  return next();
}
export function authDbFailure(error, res) {
  if (!isDatabaseUnavailable(error)) return res.status(500).json({ error: { code: 'INTERNAL_ERROR', message: 'Authentication could not be completed.' } });
  return res.status(503).json({ error: { code: 'DATABASE_UNAVAILABLE', message: 'Service is temporarily unavailable.' } });
}
