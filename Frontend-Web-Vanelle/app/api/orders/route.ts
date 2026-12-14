import { randomUUID } from 'node:crypto';
import { database } from '../../../lib/db';
import { field, isRecord, jsonError, readJson, validEmail } from '../../../lib/api';
import { productBySlug } from '../../../lib/products';
import { shippingRates } from '../../../lib/store';
import {validShippingCountry} from '../../../lib/countries';
import type { CartItem } from '../../../lib/store';

export const runtime = 'nodejs';

function parseItems(value: unknown): CartItem[] | null {
  if (!Array.isArray(value) || value.length === 0 || value.length > 25) return null;
  const items: CartItem[] = [];
  const keys = new Set<string>();
  for (const raw of value) {
    if (!isRecord(raw)) return null;
    const slug = field(raw, 'slug', 70);
    const product = productBySlug(slug);
    const size = field(raw, 'size', 25);
    const grade = field(raw, 'grade', 25);
    const qty = raw.qty;
    if (!product || !Number.isInteger(qty) || typeof qty !== 'number' || qty < 1 || qty > 99) return null;
    const sizeData = product.sizes.find(s => s.label === size);
    if (!sizeData) return null;
    const gradeData = product.grade?.find(g => g.label === grade);
    if (product.grade && !gradeData) return null;
    if (!product.grade && grade) return null;
    const key = `${slug}:${grade}:${size}`;
    if (keys.has(key)) return null;
    keys.add(key);
    const unitPrice = Math.round(sizeData.price * (gradeData?.multiplier ?? 1) * 100) / 100;
    items.push({ key, slug, name: product.name, image: product.image, grade: grade || undefined, size, qty, unitPrice });
  }
  return items;
}

export async function POST(request: Request) {
  const db = database();
  if (!db) return jsonError('Order database is not configured.', 503);
  let input: unknown;
  try { input = await readJson(request, 16_000); }
  catch { return jsonError('Invalid order information.', 400); }
  if (!isRecord(input)) return jsonError('Invalid order information.', 400);

  const email = field(input, 'email', 254).toLowerCase();
  const phone = field(input, 'phone', 25);
  const name = field(input, 'name', 110);
  const country = field(input, 'country', 80);
  const city = field(input, 'city', 120);
  const address = field(input, 'address', 300);
  const postal = field(input, 'postal', 35);
  const delivery = field(input, 'delivery', 20);
  const paymentPreference = field(input, 'paymentPreference', 60);
  const items = parseItems(input.items);

  if (!validEmail(email) || name.length < 2 || name.length > 110 || !city || !address || !postal ||
      city.length > 120 || address.length > 300 || postal.length > 35 ||
      !validShippingCountry(country) || !/^\+[\d ()-]{7,25}$/.test(phone) || !['regular', 'express'].includes(delivery) ||
      !['Card', 'Bank transfer', 'PayPal'].includes(paymentPreference) || !items) {
    return jsonError('Please review the order information and product selections.', 400);
  }

  // Price and shipping are recomputed on the server. Client-provided totals are ignored.
  const subtotalCents = items.reduce((total, item) => total + Math.round(item.unitPrice * 100) * item.qty, 0);
  const method = delivery as 'regular' | 'express';
  const shippingCents = Math.round(shippingRates[country][method] * 100);
  const totalCents = subtotalCents + shippingCents;
  const id = `VN-${randomUUID().replaceAll('-', '').slice(0, 16).toUpperCase()}`;

  try {
    await db`INSERT INTO vanelle_orders
      (id, email, customer_name, phone, country, city, address, postal, shipping_method, payment_preference, items, subtotal_cents, shipping_cents, total_cents)
      VALUES (${id}, ${email}, ${name}, ${phone}, ${country}, ${city}, ${address}, ${postal}, ${method}, ${paymentPreference}, ${JSON.stringify(items)}::jsonb, ${subtotalCents}, ${shippingCents}, ${totalCents})`;
    return Response.json({ ok: true, order: {
      id, date: new Date().toISOString(), email, phone, name, country, city, address, postal,
      items, shipping: shippingCents / 100, shippingMethod: method, paymentPreference,
      subtotal: subtotalCents / 100, total: totalCents / 100, status: 'Awaiting Payment', backendStored: true,
    } }, { status: 201, headers: { 'Cache-Control': 'no-store' } });
  } catch (error) {
    console.error('Order database request failed:', error);
    return jsonError('We could not save the order. Please try again later.', 500);
  }
}
