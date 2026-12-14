import { NextResponse } from 'next/server';
import { sessionUser } from '../../../../lib/auth';
export const runtime = 'nodejs';
export async function GET() {
  try { return NextResponse.json({ user: await sessionUser() }, { headers: { 'Cache-Control': 'no-store' } }); }
  catch (error) { console.error('Session lookup error', error); return NextResponse.json({ user: null }, { status: 503 }); }
}
