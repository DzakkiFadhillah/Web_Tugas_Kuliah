export function jsonError(message: string, status: number) {
  return Response.json({ ok: false, error: message }, { status, headers: { 'Cache-Control': 'no-store' } });
}

export async function readJson(request: Request, maxBytes = 12_000): Promise<unknown> {
  const declaredLength = Number(request.headers.get('content-length'));
  if (declaredLength > maxBytes) throw new Error('Request is too large.');
  const text = await request.text();
  if (new TextEncoder().encode(text).byteLength > maxBytes) throw new Error('Request is too large.');
  return JSON.parse(text);
}

export function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

export function field(source: Record<string, unknown>, key: string, maxLength = 255): string {
  const value = source[key];
  if (typeof value !== 'string') return '';
  return value.trim().slice(0, maxLength + 1);
}

export function validEmail(email: string) {
  return email.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}
