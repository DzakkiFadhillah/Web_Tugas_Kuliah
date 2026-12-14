import { Router } from 'express';
import { randomBytes, randomUUID } from 'node:crypto';
import bcrypt from 'bcrypt';
import rateLimit from 'express-rate-limit';
import { z } from 'zod';
import { query, withTransaction } from '../db/pool.js';
import { authDbFailure, hashToken, optionalAuth, requireAuth, SESSION_COOKIE } from '../middleware/authenticate.js';
import { env, secureCookie } from '../config/env.js';
import { failure, validEmail } from '../utils/http.js';
const router = Router();
const authLimiter = rateLimit({ windowMs: 15 * 60 * 1000, limit: 12, standardHeaders: 'draft-7', legacyHeaders: false, message: { error: { code: 'RATE_LIMITED', message: 'Too many authentication attempts.' } } });
const registerSchema = z.object({ name: z.string().trim().min(2).max(80), email: z.string().trim().max(254).refine(validEmail), password: z.string().min(10).max(128) }).strict();
const loginSchema = z.object({ email: z.string().trim().max(254).refine(validEmail), password: z.string().min(1).max(128) }).strict();
const cookieOptions = () => ({ httpOnly: true, secure: secureCookie, sameSite: 'lax', path: '/', maxAge: env.SESSION_TTL_DAYS * 86400_000 });
async function createSession(userId, res) {
  const token = randomBytes(32).toString('base64url');
  const id = randomUUID();
  await query(`INSERT INTO vanelle_sessions(id,user_id,token_hash,expires_at) VALUES($1,$2,$3,now()+($4 * interval '1 day'))`, [id, userId, hashToken(token), env.SESSION_TTL_DAYS]);
  res.cookie(SESSION_COOKIE, token, cookieOptions());
}
router.post('/register', authLimiter, async (req, res) => {
  const parsed = registerSchema.safeParse(req.body);
  if (!parsed.success) return failure(res, 'VALIDATION_ERROR', 'Enter a name, valid email, and password with at least 10 characters.', 400);
  const { name, email, password } = parsed.data;
  try {
    const passwordHash = await bcrypt.hash(password, 12);
    const result = await withTransaction(async client => {
      const result = await client.query(`INSERT INTO vanelle_users(id,name,email,password_hash) VALUES($1,$2,$3,$4) RETURNING id,name,email`, [randomUUID(), name, email.toLowerCase(), passwordHash]);
      return result.rows[0];
    });
    return res.status(201).json({ user: result });
  } catch (error) {
    if (error.code === '23505') return failure(res, 'EMAIL_IN_USE', 'An account with this email already exists.', 409);
    return authDbFailure(error, res);
  }
});
router.post('/login', authLimiter, async (req, res) => {
  const parsed = loginSchema.safeParse(req.body);
  if (!parsed.success) return failure(res, 'VALIDATION_ERROR', 'Enter a valid email address and password.', 400);
  try {
    const found = await query('SELECT id,name,email,password_hash FROM vanelle_users WHERE email=$1 LIMIT 1', [parsed.data.email.toLowerCase()]);
    if (!found.rowCount || !(await bcrypt.compare(parsed.data.password, found.rows[0].password_hash))) return failure(res, 'INVALID_CREDENTIALS', 'Email or password is incorrect.', 401);
    const { id, name, email } = found.rows[0];
    await createSession(id, res);
    return res.json({ user: { id, name, email } });
  } catch (error) { return authDbFailure(error, res); }
});
router.get('/me', optionalAuth, (req, res) => res.json({ user: req.user }));
router.post('/logout', async (req, res) => {
  const token = req.cookies?.[SESSION_COOKIE];
  try { if (token) await query('DELETE FROM vanelle_sessions WHERE token_hash=$1', [hashToken(token)]); }
  catch (error) { return authDbFailure(error, res); }
  res.clearCookie(SESSION_COOKIE, { httpOnly: true, secure: secureCookie, sameSite: 'lax', path: '/' });
  return res.json({ ok: true });
});
router.get('/session', optionalAuth, requireAuth, (req, res) => res.json({ user: req.user }));
export default router;
