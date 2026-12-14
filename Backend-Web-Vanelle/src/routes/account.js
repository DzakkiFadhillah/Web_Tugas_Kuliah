import { Router } from 'express';
import { query } from '../db/pool.js';
import { optionalAuth, requireAuth } from '../middleware/authenticate.js';
import { isDatabaseUnavailable } from '../db/pool.js';
const router = Router();
router.use(optionalAuth, requireAuth);
router.get('/', (req, res) => res.json({ user: req.user }));
router.get('/orders', async (req, res) => {
  try {
    const limit = Math.min(Math.max(Number(req.query.limit) || 20, 1), 100);
    const offset = Math.min(Math.max(Number(req.query.offset) || 0, 0), 10000);
    const result = await query(`SELECT id,created_at,email,customer_name,phone,country,city,address,postal,shipping_method,payment_preference,items,subtotal_cents,shipping_cents,total_cents,status,order_status,payment_status FROM vanelle_orders WHERE user_id=$1 ORDER BY created_at DESC LIMIT $2 OFFSET $3`, [req.user.id, limit, offset]);
    return res.json({ orders: result.rows.map(formatOrder), pagination: { limit, offset } });
  } catch (error) { return res.status(isDatabaseUnavailable(error) ? 503 : 500).json({ error: { code: isDatabaseUnavailable(error) ? 'DATABASE_UNAVAILABLE' : 'INTERNAL_ERROR', message: 'Could not load your order history.' } }); }
});
router.get('/orders/:id', async (req, res) => {
  try {
    const result = await query(`SELECT id,created_at,email,customer_name,phone,country,city,address,postal,shipping_method,payment_preference,items,subtotal_cents,shipping_cents,total_cents,status,order_status,payment_status FROM vanelle_orders WHERE id=$1 AND user_id=$2 LIMIT 1`, [req.params.id.toUpperCase(), req.user.id]);
    if (!result.rowCount) return res.status(404).json({ error: { code: 'ORDER_NOT_FOUND', message: 'Order not found.' } });
    return res.json({ order: formatOrder(result.rows[0]) });
  } catch (error) { return res.status(isDatabaseUnavailable(error) ? 503 : 500).json({ error: { code: isDatabaseUnavailable(error) ? 'DATABASE_UNAVAILABLE' : 'INTERNAL_ERROR', message: 'Could not load this order.' } }); }
});
function formatOrder(row) {
  return { id: row.id, date: row.created_at, email: row.email, phone: row.phone, name: row.customer_name, country: row.country, city: row.city, address: row.address, postal: row.postal, items: Array.isArray(row.items) ? row.items : [], shipping: Number(row.shipping_cents) / 100, shippingMethod: row.shipping_method, paymentPreference: row.payment_preference, subtotal: Number(row.subtotal_cents) / 100, total: Number(row.total_cents) / 100, status: row.status === 'awaiting_payment' ? 'Awaiting Payment' : 'Recorded', backendStored: true };
}
export default router;
