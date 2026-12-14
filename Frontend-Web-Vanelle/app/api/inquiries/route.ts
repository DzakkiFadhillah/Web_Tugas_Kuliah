import { randomUUID } from 'node:crypto';
import { database } from '../../../lib/db';
import { field, isRecord, jsonError, readJson, validEmail } from '../../../lib/api';

export const runtime = 'nodejs';

export async function POST(request: Request) {
  const db = database();
  if (!db) return jsonError('The inquiry inbox is not connected yet. Please try again later.', 503);

  let input: unknown;
  try { input = await readJson(request); }
  catch { return jsonError('Please check the form and try again.', 400); }
  if (!isRecord(input)) return jsonError('Invalid form submission.', 400);

  // Honeypot must stay empty for normal visitors.
  if (field(input, 'website', 120)) return Response.json({ ok: true, reference: 'RECEIVED' });

  const type = field(input, 'type', 30);
  const name = field(input, 'name', 90);
  const email = field(input, 'email', 254).toLowerCase();
  const subject = field(input, 'subject', 140);
  const message = field(input, 'message', 3000);
  const company = field(input, 'company', 140);
  const product = field(input, 'product', 100);
  const quantity = field(input, 'quantity', 60);
  const destination = field(input, 'destination', 110);

  if (!['customer', 'business'].includes(type)) return jsonError('Choose an inquiry type.', 400);
  if (name.length < 2 || name.length > 90 || !validEmail(email)) return jsonError('Check your name and email address.', 400);
  if (subject.length < 4 || subject.length > 140 || message.length < 12 || message.length > 3000) return jsonError('Add a subject and a message of at least 12 characters.', 400);
  if ([company, product, quantity, destination].some(x => x.length > 140)) return jsonError('One of the fields is too long.', 400);

  try {
    // A modest per-email throttle to reduce form abuse; use dedicated rate limiting if publicly operated.
    const recent = await db`SELECT count(*)::int AS total FROM vanelle_inquiries WHERE email = ${email} AND created_at > NOW() - INTERVAL '1 hour'`;
    if (Number(recent[0]?.total ?? 0) >= 3) return jsonError('Too many inquiries. Please try again later.', 429);
    const id = randomUUID();
    await db`INSERT INTO vanelle_inquiries (id, inquiry_type, name, email, subject, message, company, product, quantity, destination)
      VALUES (${id}, ${type}, ${name}, ${email}, ${subject}, ${message}, ${company || null}, ${product || null}, ${quantity || null}, ${destination || null})`;
    return Response.json({ ok: true, reference: `VNI-${id.slice(0, 8).toUpperCase()}` }, { status: 201, headers: { 'Cache-Control': 'no-store' } });
  } catch (error) {
    console.error('Inquiry database request failed:', error);
    return jsonError('We could not save your message. Please try again later.', 500);
  }
}
