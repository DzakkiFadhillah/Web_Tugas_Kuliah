import { NextResponse } from 'next/server';
import { database } from '../../../../lib/db';
import { digestToken, originAllowed, SESSION_COOKIE, sessionCookieOptions } from '../../../../lib/auth';
import { cookies } from 'next/headers';
export const runtime = 'nodejs';
export async function POST(request: Request) {
  if (!originAllowed(request)) return NextResponse.json({ error: 'Invalid request origin.' }, { status: 403 });
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  const db = database();
  if (token && db) {
    try { await db`DELETE FROM vanelle_sessions WHERE token_hash = ${digestToken(token)}`; }
    catch (error) { console.error('Session cleanup error', error); }
  }
  const response = NextResponse.json({ ok: true });
  response.cookies.set(SESSION_COOKIE, '', { ...sessionCookieOptions(), maxAge: 0 });
  return response;
}
