import { NextResponse } from 'next/server';
import { randomUUID } from 'node:crypto';
import { database } from '../../../../lib/db';
import { digestToken, hashPassword, makeSessionToken, normalizedEmail, originAllowed, SESSION_AGE, SESSION_COOKIE, sessionCookieOptions } from '../../../../lib/auth';
export const runtime = 'nodejs';
export async function POST(request: Request) {
  if (!originAllowed(request)) return NextResponse.json({ error: 'Invalid request origin.' }, { status: 403 });
  const db = database();
  if (!db) return NextResponse.json({ error: 'Account registration is unavailable until the database is configured.' }, { status: 503 });
  try {
    const body = await request.json();
    const name = String(body?.name || '').trim();
    const email = normalizedEmail(String(body?.email || ''));
    const password = String(body?.password || '');
    if (name.length < 2 || name.length > 80 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254 || password.length < 10 || password.length > 128)
      return NextResponse.json({ error: 'Enter a name, valid email, and password of 10 to 128 characters.' }, { status: 400 });
    const found = await db`SELECT id FROM vanelle_users WHERE email = ${email} LIMIT 1`;
    if (found.length) return NextResponse.json({ error: 'An account with this email already exists.' }, { status: 409 });
    const id = randomUUID();
    const passwordHash = await hashPassword(password);
    await db`INSERT INTO vanelle_users (id,name,email,password_hash) VALUES (${id},${name},${email},${passwordHash})`;
    const token = makeSessionToken();
    await db`INSERT INTO vanelle_sessions (id,user_id,token_hash,expires_at) VALUES (${randomUUID()},${id},${digestToken(token)},${new Date(Date.now() + SESSION_AGE * 1000).toISOString()})`;
    const response = NextResponse.json({ user: { id, name, email } }, { status: 201 });
    response.cookies.set(SESSION_COOKIE, token, sessionCookieOptions());
    return response;
  } catch (error) {
    console.error('Account registration failed', error);
    return NextResponse.json({ error: 'Could not create your account. Please try again.' }, { status: 500 });
  }
}
