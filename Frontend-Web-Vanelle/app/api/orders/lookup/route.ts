import { database } from '../../../../lib/db';
import { field, isRecord, jsonError, readJson, validEmail } from '../../../../lib/api';

export const runtime = 'nodejs';

export async function POST(request: Request) {
  const db = database();
  if (!db) return jsonError('Order database is not configured.', 503);
  let input: unknown;
  try { input = await readJson(request, 2000); }
  catch { return jsonError('Invalid lookup information.', 400); }
  if (!isRecord(input)) return jsonError('Invalid lookup information.', 400);
  const orderId = field(input, 'orderId', 50).toUpperCase();
  const email = field(input, 'email', 254).toLowerCase();
  if (!/^VN-[A-F0-9]{16}$/.test(orderId) || !validEmail(email)) return jsonError('No matching order found.', 404);

  try {
    const rows = await db`SELECT id, created_at, country, city, status, items, subtotal_cents, shipping_cents, total_cents
      FROM vanelle_orders WHERE id = ${orderId} AND email = ${email} LIMIT 1`;
    if (!rows.length) return jsonError('No matching order found.', 404);
    const row = rows[0];
    // Do not expose the stored full street address or customer contact information.
    return Response.json({ ok: true, order: {
      id: row.id,
      date: row.created_at,
      destination: `${row.city}, ${row.country}`,
      status: row.status === 'awaiting_payment' ? 'Awaiting Payment' : 'Recorded',
      items: row.items,
      subtotal: Number(row.subtotal_cents) / 100,
      shipping: Number(row.shipping_cents) / 100,
      total: Number(row.total_cents) / 100,
    } }, { headers: { 'Cache-Control': 'no-store' } });
  } catch (error) {
    console.error('Order lookup failed:', error);
    return jsonError('Unable to look up this order. Please try again later.', 500);
  }
}
