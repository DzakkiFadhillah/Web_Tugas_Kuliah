import { Router } from 'express';
import { randomUUID } from 'node:crypto';
import rateLimit from 'express-rate-limit';
import { z } from 'zod';
import { query, isDatabaseUnavailable } from '../db/pool.js';
import { legacyError, validEmail } from '../utils/http.js';
const router = Router();
router.use(rateLimit({ windowMs: 60 * 60 * 1000, limit: 20, standardHeaders: 'draft-7', legacyHeaders: false }));
const schema = z.object({ type: z.enum(['customer','business']), name: z.string().trim().min(2).max(90), email: z.string().trim().max(254).refine(validEmail), subject: z.string().trim().min(4).max(140), message: z.string().trim().min(12).max(3000), company: z.string().trim().max(140).optional().default(''), product: z.string().trim().max(100).optional().default(''), quantity: z.string().trim().max(60).optional().default(''), destination: z.string().trim().max(110).optional().default(''), website: z.string().max(120).optional().default('') });
router.post('/', async (req, res) => {
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) return legacyError(res, 'Please check the form and try again.', 400);
  const input = parsed.data;
  if (input.website.trim()) return res.json({ ok: true, reference: 'RECEIVED' });
  const email = input.email.toLowerCase();
  try {
    const recent = await query(`SELECT count(*)::int AS total FROM vanelle_inquiries WHERE email=$1 AND created_at > now()-interval '1 hour'`, [email]);
    if (Number(recent.rows[0]?.total ?? 0) >= 3) return legacyError(res, 'Too many inquiries. Please try again later.', 429);
    const id = randomUUID();
    await query(`INSERT INTO vanelle_inquiries(id,inquiry_type,name,email,subject,message,company,product,quantity,destination) VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)`, [id,input.type,input.name,email,input.subject,input.message,input.company || null,input.product || null,input.quantity || null,input.destination || null]);
    return res.status(201).json({ ok: true, reference: `VNI-${id.slice(0,8).toUpperCase()}` });
  } catch (error) {
    const unavailable = isDatabaseUnavailable(error);
    return legacyError(res, unavailable ? 'The inquiry inbox is not connected yet. Please try again later.' : 'We could not save your message. Please try again later.', unavailable ? 503 : 500);
  }
});
export default router;
