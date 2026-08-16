import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';
import { randomUUID } from 'node:crypto';

const root = fileURLToPath(new URL('./public/', import.meta.url));
const port = Number(process.env.PORT || 3000);
const mime = { '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.svg': 'image/svg+xml' };
const orders = [];

const baseRates = [
  { id: 'tether', symbol: 'USDT', name: 'تتر', price: 91340, change: 0.18, color: '#25a17b' },
  { id: 'bitcoin', symbol: 'BTC', name: 'بیت‌کوین', price: 8932000000, change: 2.54, color: '#f7931a' },
  { id: 'ethereum', symbol: 'ETH', name: 'اتریوم', price: 326400000, change: 1.27, color: '#627eea' },
  { id: 'tron', symbol: 'TRX', name: 'ترون', price: 24510, change: -0.42, color: '#ef0027' }
];

function json(res, status, payload) {
  res.writeHead(status, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' });
  res.end(JSON.stringify(payload));
}

async function readBody(req) {
  const chunks = [];
  for await (const chunk of req) {
    chunks.push(chunk);
    if (Buffer.concat(chunks).length > 50_000) throw new Error('payload_too_large');
  }
  return JSON.parse(Buffer.concat(chunks).toString() || '{}');
}

export const server = createServer(async (req, res) => {
  const url = new URL(req.url, `http://${req.headers.host || 'localhost'}`);

  if (req.method === 'GET' && url.pathname === '/api/rates') {
    const pulse = Math.sin(Date.now() / 400000) * 0.001;
    return json(res, 200, { updatedAt: new Date().toISOString(), rates: baseRates.map(item => ({ ...item, price: Math.round(item.price * (1 + pulse)) })) });
  }

  if (req.method === 'POST' && url.pathname === '/api/orders') {
    try {
      const body = await readBody(req);
      const amount = Number(body.amount);
      if (!body.asset || !Number.isFinite(amount) || amount <= 0) return json(res, 422, { error: 'اطلاعات سفارش کامل نیست.' });
      const order = { id: `AZ-${randomUUID().slice(0, 8).toUpperCase()}`, asset: String(body.asset).slice(0, 12), amount, createdAt: new Date().toISOString() };
      orders.push(order);
      return json(res, 201, { message: 'پیش‌فاکتور شما آماده شد.', order });
    } catch {
      return json(res, 400, { error: 'درخواست نامعتبر است.' });
    }
  }

  if (!['GET', 'HEAD'].includes(req.method)) return json(res, 405, { error: 'Method not allowed' });
  const requested = url.pathname === '/' ? 'index.html' : decodeURIComponent(url.pathname).replace(/^\/+/, '');
  const safePath = normalize(requested).replace(/^(\.\.(\/|\\|$))+/, '');
  try {
    const body = await readFile(join(root, safePath));
    res.writeHead(200, { 'content-type': mime[extname(safePath)] || 'application/octet-stream', 'x-content-type-options': 'nosniff' });
    res.end(req.method === 'HEAD' ? undefined : body);
  } catch {
    res.writeHead(404, { 'content-type': 'text/plain; charset=utf-8' });
    res.end('یافت نشد');
  }
});

if (process.env.NODE_ENV !== 'test') server.listen(port, () => console.log(`Arzipay running at http://localhost:${port}`));
