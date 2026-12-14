import { Router } from 'express';
import { randomUUID } from 'node:crypto';
import { z } from 'zod';
import { query, withTransaction, isDatabaseUnavailable } from '../db/pool.js';
import { productBySlug } from '../catalog/products.js';
import { shippingRates, validShippingCountry } from '../catalog/shipping.js';
import { optionalAuth, requireAuth } from '../middleware/authenticate.js';
import { legacyError, validEmail } from '../utils/http.js';
const router = Router();
const itemSchema = z.object({ slug: z.string().trim().min(1).max(70), size: z.string().trim().min(1).max(25), grade: z.string().trim().max(25).optional().default(''), qty: z.number().int().min(1).max(99) });
const orderSchema = z.object({ email: z.string().trim().max(254).refine(validEmail), phone: z.string().trim().min(8).max(25).regex(/^\+[\d ()-]{7,25}$/), name: z.string().trim().min(2).max(110), country: z.string().trim().min(1).max(80), city: z.string().trim().min(1).max(120), address: z.string().trim().min(1).max(300), postal: z.string().trim().min(1).max(35), delivery: z.enum(['regular','express']), paymentPreference: z.enum(['Card','Bank transfer','PayPal']), items: z.array(itemSchema).min(1).max(25) });
function priceItems(rawItems) {
  const keys = new Set();
  const items = [];
  for (const raw of rawItems) {
    const product = productBySlug(raw.slug);
    if (!product) return null;
    const size = product.sizes.find(option => option.label === raw.size);
    const grade = product.grade?.find(option => option.label === raw.grade);
    if (!size || (product.grade && !grade) || (!product.grade && raw.grade)) return null;
    const key = `${raw.slug}:${raw.grade}:${raw.size}`;
    if (keys.has(key)) return null;
    keys.add(key);
    const unitPriceCents = Math.round(size.price * (grade?.multiplier ?? 1) * 100);
    items.push({ key, slug: product.slug, name: product.name, image: product.image, ...(raw.grade ? { grade: raw.grade } : {}), size: raw.size, qty: raw.qty, unitPrice: unitPriceCents / 100 });
  }
  return items;
}
function formatOrder(row, includeAddress = true) {
  const order = { id: row.id, date: row.created_at, email: row.email, phone: row.phone, name: row.customer_name, country: row.country, city: row.city, items: Array.isArray(row.items) ? row.items : [], shipping: Number(row.shipping_cents) / 100, shippingMethod: row.shipping_method, paymentPreference: row.payment_preference, subtotal: Number(row.subtotal_cents) / 100, total: Number(row.total_cents) / 100, status: row.status === 'awaiting_payment' ? 'Awaiting Payment' : 'Recorded', backendStored: true };
  if (includeAddress) { order.address = row.address; order.postal = row.postal; }
  return order;
}
function dbError(res, error, message) { return legacyError(res, isDatabaseUnavailable(error) ? 'Order database is not configured or is temporarily unavailable.' : message, isDatabaseUnavailable(error) ? 503 : 500); }
router.post('/lookup', async (req, res) => {
  const schema = z.object({ orderId: z.string().trim().max(50), email: z.string().trim().max(254).refine(validEmail) });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) return legacyError(res, 'No matching order found.', 404);
  const id = parsed.data.orderId.toUpperCase();
  const email = parsed.data.email.toLowerCase();
  if (!/^VN-[A-F0-9]{16}$/.test(id)) return legacyError(res, 'No matching order found.', 404);
  try {
    const result = await query(`SELECT id,created_at,country,city,status,items,subtotal_cents,shipping_cents,total_cents FROM vanelle_orders WHERE id=$1 AND lower(email)=lower($2) LIMIT 1`, [id, email]);
    if (!result.rowCount) return legacyError(res, 'No matching order found.', 404);
    const row = result.rows[0];
    return res.json({ ok: true, order: { id: row.id, date: row.created_at, destination: `${row.city}, ${row.country}`, status: row.status === 'awaiting_payment' ? 'Awaiting Payment' : 'Recorded', items: Array.isArray(row.items) ? row.items : [], subtotal: Number(row.subtotal_cents) / 100, shipping: Number(row.shipping_cents) / 100, total: Number(row.total_cents) / 100 } });
  } catch (error) { return dbError(res, error, 'Unable to look up this order. Please try again later.'); }
});
router.post('/', optionalAuth, async (req, res) => {
  const parsed = orderSchema.safeParse(req.body);
  if (!parsed.success) return legacyError(res, 'Please review the order information and product selections.', 400);
  const input = parsed.data;
  if (!validShippingCountry(input.country)) return legacyError(res, 'Please review the order information and product selections.', 400);
  const items = priceItems(input.items);
  if (!items) return legacyError(res, 'Please review the order information and product selections.', 400);
  const subtotalCents = items.reduce((sum, item) => sum + Math.round(item.unitPrice * 100) * item.qty, 0);
  const shippingCents = Math.round(shippingRates[input.country][input.delivery] * 100);
  const totalCents = subtotalCents + shippingCents;
  const id = `VN-${randomUUID().replaceAll('-', '').slice(0, 16).toUpperCase()}`;
  try {
    const created = await withTransaction(async client => {
      const insert = await client.query(`INSERT INTO vanelle_orders(id,user_id,email,customer_name,phone,country,city,address,postal,shipping_method,payment_preference,items,subtotal_cents,shipping_cents,total_cents,order_status,payment_status) VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12::jsonb,$13,$14,$15,'placed','unpaid') RETURNING created_at`, [id, req.user?.id ?? null, input.email.toLowerCase(), input.name, input.phone, input.country, input.city, input.address, input.postal, input.delivery, input.paymentPreference, JSON.stringify(items), subtotalCents, shippingCents, totalCents]);
      for (const item of items) await client.query(`INSERT INTO vanelle_order_items(order_id,item_key,slug,name,image,grade,size,qty,unit_price_cents,line_total_cents) VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)`, [id, item.key, item.slug, item.name, item.image, item.grade ?? null, item.size, item.qty, Math.round(item.unitPrice * 100), Math.round(item.unitPrice * 100) * item.qty]);
      return insert.rows[0];
    });
    return res.status(201).json({ ok: true, order: { id, date: created.created_at, email: input.email.toLowerCase(), phone: input.phone, name: input.name, country: input.country, city: input.city, address: input.address, postal: input.postal, items, shipping: shippingCents / 100, shippingMethod: input.delivery, paymentPreference: input.paymentPreference, subtotal: subtotalCents / 100, total: totalCents / 100, status: 'Awaiting Payment', backendStored: true } });
  } catch (error) { return dbError(res, error, 'We could not save the order. Please try again later.'); }
});
router.get('/', optionalAuth, requireAuth, async (req, res) => {
  try {
    const result = await query(`SELECT id,created_at,email,customer_name,phone,country,city,address,postal,shipping_method,payment_preference,items,subtotal_cents,shipping_cents,total_cents,status FROM vanelle_orders WHERE user_id=$1 ORDER BY created_at DESC LIMIT 100`, [req.user.id]);
    return res.json({ orders: result.rows.map(row => formatOrder(row)) });
  } catch (error) { return res.status(isDatabaseUnavailable(error) ? 503 : 500).json({ error: { code: 'ORDER_READ_FAILED', message: 'Could not load orders.' } }); }
});
router.get('/:id', optionalAuth, requireAuth, async (req, res) => {
  try {
    const result = await query(`SELECT id,created_at,email,customer_name,phone,country,city,address,postal,shipping_method,payment_preference,items,subtotal_cents,shipping_cents,total_cents,status FROM vanelle_orders WHERE id=$1 AND user_id=$2 LIMIT 1`, [req.params.id.toUpperCase(), req.user.id]);
    if (!result.rowCount) return res.status(404).json({ error: { code: 'ORDER_NOT_FOUND', message: 'Order not found.' } });
    return res.json({ order: formatOrder(result.rows[0]) });
  } catch (error) { return res.status(isDatabaseUnavailable(error) ? 503 : 500).json({ error: { code: 'ORDER_READ_FAILED', message: 'Could not load this order.' } }); }
});
export default router;
