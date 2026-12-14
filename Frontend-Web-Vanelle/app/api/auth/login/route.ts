import { NextResponse } from 'next/server';
import { randomUUID } from 'node:crypto';
import { database } from '../../../../lib/db';
import { digestToken, makeSessionToken, normalizedEmail, originAllowed, SESSION_AGE, SESSION_COOKIE, sessionCookieOptions, verifyPassword } from '../../../../lib/auth';
export const runtime = 'nodejs';
export async function POST(request: Request) {
  if (!originAllowed(request)) return NextResponse.json({ error: 'Invalid request origin.' }, { status: 403 });
  const db = database();
  if (!db) return NextResponse.json({ error: 'Sign in is unavailable until the database is configured.' }, { status: 503 });
  try {
    const body = await request.json();
    const email = normalizedEmail(String(body?.email || ''));
    const password = String(body?.password || '');
    if (!email || !password || email.length > 254 || password.length > 128) return NextResponse.json({ error: 'Enter your email and password.' }, { status: 400 });
    const rows = await db`SELECT id, name, email, password_hash FROM vanelle_users WHERE email = ${email} LIMIT 1`;
    const user = rows[0];
    if (!user || !(await verifyPassword(password, String(user.password_hash))))
      return NextResponse.json({ error: 'Incorrect email or password.' }, { status: 401 });
    const token = makeSessionToken();
    await db`INSERT INTO vanelle_sessions (id,user_id,token_hash,expires_at) VALUES (${randomUUID()},${String(user.id)},${digestToken(token)},${new Date(Date.now() + SESSION_AGE * 1000).toISOString()})`;
    const response = NextResponse.json({ user: { id: String(user.id), name: String(user.name), email: String(user.email) } });
    response.cookies.set(SESSION_COOKIE, token, sessionCookieOptions());
    return response;
  } catch (error) {
    console.error('Login failed', error);
    return NextResponse.json({ error: 'Sign in failed. Please try again.' }, { status: 500 });
  }
}
