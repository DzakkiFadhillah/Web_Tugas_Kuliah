export function legacyError(res, message, status) { return res.status(status).json({ ok: false, error: message }); }
export function failure(res, code, message, status) { return res.status(status).json({ error: { code, message } }); }
export function validEmail(value) { return typeof value === 'string' && value.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value); }
export function boundedText(value, max) { return typeof value === 'string' ? value.trim().slice(0, max + 1) : ''; }
