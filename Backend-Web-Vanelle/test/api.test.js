import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import request from 'supertest';
import { createApp } from '../src/app.js';
import { setPoolForTests, resetPoolForTests } from '../src/db/pool.js';

const app = createApp();
const origin = 'http://localhost:3000';
const cart = [{ slug: 'vanilla-beans', size: '25 g', grade: 'Grade A', qty: 2, unitPrice: 0.01 }];
function fakePool({ query = async () => ({ rows: [], rowCount: 0 }), clientQuery } = {}) {
  const client = { query: clientQuery ?? query, release() {} };
  return { query, async connect() { return client; }, async end() {} };
}
test('catalog exposes the frontend product prices and shipping estimates', async () => {
  const response = await request(app).get('/api/catalog');
  assert.equal(response.status, 200);
  assert.equal(response.body.products.length, 6);
  assert.equal(response.body.products[0].sizes[0].price, 12.9);
  assert.equal(response.body.shippingRates.Indonesia.regular, 5);
  assert.equal(response.body.shippingRates['United States'].express, 48);
  assert.ok(response.body.countries.some(country => country.name === 'Indonesia'));
});
test('mutations reject missing and untrusted origins', async () => {
  const preflight = await request(app).options('/api/orders').set('Origin', origin).set('Access-Control-Request-Method', 'POST');
  assert.equal(preflight.status, 204);
  const missing = await request(app).post('/api/inquiries').send({});
  assert.equal(missing.status, 403);
  const forbidden = await request(app).post('/api/inquiries').set('Origin', 'https://attacker.invalid').send({});
  assert.equal(forbidden.status, 403);
});
test('order creation ignores client prices and writes legacy plus normalized snapshots', async () => {
  const statements = [];
  const pool = fakePool({ clientQuery: async (sql, values) => {
    statements.push({ sql, values });
    if (sql.includes('INSERT INTO vanelle_orders')) return { rows: [{ created_at: new Date('2026-01-02T03:04:05.000Z') }], rowCount: 1 };
    return { rows: [], rowCount: 1 };
  } });
  setPoolForTests(pool);
  try {
    const response = await request(app).post('/api/orders').set('Origin', origin).send({ email: 'Shopper@example.com', phone: '+1 555 555 1212', name: 'Test Shopper', country: 'Indonesia', city: 'Jakarta', address: 'Example Street 1', postal: '12345', delivery: 'regular', paymentPreference: 'Card', items: cart });
    assert.equal(response.status, 201);
    assert.equal(response.body.ok, true);
    assert.equal(response.body.order.subtotal, 34.84);
    assert.equal(response.body.order.shipping, 5);
    assert.equal(response.body.order.total, 39.84);
    assert.equal(statements.filter(statement => statement.sql.includes('INSERT INTO vanelle_order_items')).length, 1);
    const legacy = statements.find(statement => statement.sql.includes('INSERT INTO vanelle_orders'));
    assert.equal(JSON.parse(legacy.values[11])[0].unitPrice, 17.42);
    assert.equal(legacy.values[2], 'shopper@example.com');
  } finally { resetPoolForTests(); }
});
test('order lookup returns legacy-compatible 503 when database is unavailable', async () => {
  setPoolForTests(fakePool({ query: async () => { throw Object.assign(new Error('offline'), { code: 'ECONNREFUSED' }); } }));
  try {
    const response = await request(app).post('/api/orders/lookup').set('Origin', origin).send({ orderId: 'VN-0123456789ABCDEF', email: 'shopper@example.com' });
    assert.equal(response.status, 503);
    assert.equal(response.body.ok, false);
    assert.equal(typeof response.body.error, 'string');
  } finally { resetPoolForTests(); }
});
test('registration requires sign-in and login stores only a SHA-256 session-token hash', async () => {
  let storedPasswordHash;
  let storedTokenHash;
  const user = { id: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', name: 'Test User', email: 'test@example.com' };
  const pool = fakePool({ query: async (sql, values) => {
    if (sql.includes('INSERT INTO vanelle_users')) { storedPasswordHash = values[3]; return { rows: [user], rowCount: 1 }; }
    if (sql.includes('INSERT INTO vanelle_sessions')) { storedTokenHash = values[2]; return { rows: [], rowCount: 1 }; }
    if (sql.includes('SELECT id,name,email,password_hash FROM vanelle_users')) return { rows: [{ ...user, password_hash: storedPasswordHash }], rowCount: 1 };
    if (sql.includes('JOIN vanelle_users')) return { rows: [user], rowCount: 1 };
    return { rows: [], rowCount: 1 };
  } });
  setPoolForTests(pool);
  try {
    const agent = request.agent(app);
    const response = await agent.post('/api/auth/register').set('Origin', origin).send({ name: 'Test User', email: 'TEST@example.com', password: 'a sufficiently long password' });
    assert.equal(response.status, 201);
    assert.deepEqual(response.body.user, user);
    assert.equal(response.body.user.password_hash, undefined);
    assert.match(storedPasswordHash, /^\$2[aby]\$/);
    assert.equal(response.headers['set-cookie'], undefined);
    assert.equal((await agent.get('/api/auth/me')).body.user, null);
    assert.equal(storedTokenHash, undefined);

    const login = await agent.post('/api/auth/login').set('Origin', origin).send({ email: 'TEST@example.com', password: 'a sufficiently long password' });
    assert.equal(login.status, 200);
    const cookie = login.headers['set-cookie'][0];
    assert.match(cookie, /vanelle_session=/);
    assert.match(cookie, /HttpOnly/i);
    const token = cookie.match(/vanelle_session=([^;]+)/)[1];
    assert.equal(storedTokenHash, createHash('sha256').update(token).digest('hex'));
    assert.notEqual(storedTokenHash, token);
    const me = await agent.get('/api/auth/me');
    assert.deepEqual(me.body.user, user);
    const accountOrders = await agent.get('/api/account/orders');
    assert.deepEqual(accountOrders.body.orders, []);
    const logout = await agent.post('/api/auth/logout').set('Origin', origin);
    assert.equal(logout.status, 200);
    assert.equal(logout.body.ok, true);
    assert.equal((await agent.get('/api/auth/me')).body.user, null);
  } finally { resetPoolForTests(); }
});

test('migration projects legacy JSONB without rewriting source orders and enables RLS', async () => {
  const sql = await readFile(new URL('../migrations/0002_accounts_normalized_items_rls.sql', import.meta.url), 'utf8');
  assert.match(sql, /INSERT INTO vanelle_order_items[\s\S]*?jsonb_array_elements/);
  assert.doesNotMatch(sql, /UPDATE\s+vanelle_orders\s+SET\s+items/i);
  for (const table of ['vanelle_orders','vanelle_inquiries','vanelle_users','vanelle_sessions','vanelle_order_items']) {
    assert.match(sql, new RegExp(`ALTER TABLE ${table} ENABLE ROW LEVEL SECURITY`));
  }
});

test('inquiry submission preserves the legacy success shape', async () => {
  const pool = fakePool({ query: async sql => sql.includes('count(*)') ? { rows: [{ total: 0 }], rowCount: 1 } : { rows: [], rowCount: 1 } });
  setPoolForTests(pool);
  try {
    const response = await request(app).post('/api/inquiries').set('Origin', origin).send({ type: 'customer', name: 'Test Sender', email: 'SENDER@example.com', subject: 'Product question', message: 'Please share more information about your vanilla products.' });
    assert.equal(response.status, 201);
    assert.equal(response.body.ok, true);
    assert.match(response.body.reference, /^VNI-[A-F0-9]{8}$/);
  } finally { resetPoolForTests(); }
});
