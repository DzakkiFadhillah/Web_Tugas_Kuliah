/** Server-side account sessions. Passwords and session tokens never go to localStorage. */
import 'server-only';
import { cookies } from 'next/headers';
import { createHash, randomBytes, scrypt as scryptCallback, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';
import { database } from './db';

const scrypt = promisify(scryptCallback);
export const SESSION_COOKIE = 'vanelle_session';
export const SESSION_AGE = 60 * 60 * 24 * 14;
export type AccountUser = { id: string; name: string; email: string };

export const normalizedEmail = (value: string) => value.trim().toLowerCase();
export const digestToken = (token: string) => createHash('sha256').update(token).digest('hex');

export async function hashPassword(password: string) {
  const salt = randomBytes(16).toString('hex');
  const key = (await scrypt(password, salt, 64)) as Buffer;
  return `scrypt:${salt}:${key.toString('hex')}`;
}
export async function verifyPassword(password: string, stored: string) {
  const [algorithm, salt, keyHex] = stored.split(':');
  if (algorithm !== 'scrypt' || !salt || !keyHex || keyHex.length !== 128) return false;
  const calculated = (await scrypt(password, salt, 64)) as Buffer;
  const expected = Buffer.from(keyHex, 'hex');
  return expected.length === calculated.length && timingSafeEqual(expected, calculated);
}
export function makeSessionToken() { return randomBytes(32).toString('base64url'); }
export function sessionCookieOptions() {
  return { httpOnly: true, sameSite: 'lax' as const, secure: process.env.NODE_ENV === 'production', path: '/', maxAge: SESSION_AGE };
}
export async function sessionUser(): Promise<AccountUser | null> {
  const databaseClient = database();
  if (!databaseClient) return null;
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!token) return null;
  const rows = await databaseClient`
    SELECT u.id, u.name, u.email FROM vanelle_users u
    JOIN vanelle_sessions s ON s.user_id = u.id
    WHERE s.token_hash = ${digestToken(token)} AND s.expires_at > NOW()
    LIMIT 1
  `;
  const row = rows[0];
  return row ? { id: String(row.id), name: String(row.name), email: String(row.email) } : null;
}
/** Basic same-origin check for browser credential requests. */
export function originAllowed(request: Request): boolean {
  const origin = request.headers.get('origin');
  if (!origin) return false;
  try { return new URL(origin).host === request.headers.get('host'); } catch { return false; }
}
