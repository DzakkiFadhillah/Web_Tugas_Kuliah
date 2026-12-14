import { allowedOrigins } from '../config/env.js';

export function originGuard(req, res, next) {
  if (['GET', 'HEAD', 'OPTIONS'].includes(req.method)) return next();
  const origin = req.get('origin');
  if (!origin) return res.status(403).json({ error: { code: 'ORIGIN_REQUIRED', message: 'A valid request origin is required.' } });
  let parsed;
  try { parsed = new URL(origin); } catch { return res.status(403).json({ error: { code: 'ORIGIN_INVALID', message: 'Request origin is not allowed.' } }); }
  const requestOrigin = `${req.protocol}://${req.get('host')}`;
  if (!allowedOrigins.includes(parsed.origin) && parsed.origin !== requestOrigin) return res.status(403).json({ error: { code: 'ORIGIN_FORBIDDEN', message: 'Request origin is not allowed.' } });
  return next();
}
