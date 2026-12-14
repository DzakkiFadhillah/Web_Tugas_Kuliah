// Public status probe for deployment checks. Never returns secrets.
export const dynamic = 'force-dynamic';
export async function GET() {
  const configured = Boolean(process.env.DATABASE_URL);
  return Response.json({
    app: 'Vanelle',
    ok: true,
    dataMode: configured ? 'database-enabled' : 'browser-demo',
    paymentMode: 'simulation',
  }, { headers: { 'Cache-Control': 'no-store' } });
}
