import test from 'node:test';
import assert from 'node:assert/strict';

process.env.NODE_ENV = 'test';
const { server } = await import('../server.mjs');

test('serves rates and validates orders', async (t) => {
  await new Promise(resolve => server.listen(0, resolve));
  t.after(() => server.close());
  const base = `http://127.0.0.1:${server.address().port}`;
  const rates = await fetch(`${base}/api/rates`).then(r => r.json());
  assert.equal(rates.rates.length, 4);
  const invalid = await fetch(`${base}/api/orders`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: '{}' });
  assert.equal(invalid.status, 422);
  const valid = await fetch(`${base}/api/orders`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ asset: 'USDT', amount: 100 }) });
  assert.equal(valid.status, 201);
  assert.match((await valid.json()).order.id, /^AZ-/);
});

test('serves the Persian landing page', async (t) => {
  await new Promise(resolve => server.listen(0, resolve));
  t.after(() => server.close());
  const response = await fetch(`http://127.0.0.1:${server.address().port}/`);
  assert.equal(response.status, 200);
  const html = await response.text();
  assert.match(html, /سرمایه‌گذاری/);
  assert.match(html, /href="styles\.css"/);
  assert.match(html, /src="app\.js"/);
});
