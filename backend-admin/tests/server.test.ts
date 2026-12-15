import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { z } from 'zod';

process.env.ENABLE_CRONS = 'false';

import '../api/config/env';
import { app } from '../api/app';
import { validateRequest } from '../api/middleware/validate';

function startTestServer(): Promise<{ server: http.Server; baseUrl: string }> {
  return new Promise((resolve) => {
    const srv = http.createServer(app);
    srv.listen(0, '127.0.0.1', () => {
      const addr = srv.address();
      if (!addr || typeof addr === 'string') {
        throw new Error('Failed to bind test server');
      }
      resolve({ server: srv, baseUrl: `http://127.0.0.1:${addr.port}` });
    });
  });
}

test('GET /health returns 200 OK with CORS credentials support for client-user', async () => {
  const { server, baseUrl } = await startTestServer();
  try {
    const res = await fetch(`${baseUrl}/health`, {
      headers: { Origin: 'http://localhost:5173' },
    });
    assert.equal(res.status, 200);
    assert.equal(res.headers.get('access-control-allow-origin'), 'http://localhost:5173');
    assert.equal(res.headers.get('access-control-allow-credentials'), 'true');
    const body = await res.json();
    assert.equal(body.status, 'ok');
    assert.equal(body.service, 'cihuy-backend-admin');
  } finally {
    server.closeAllConnections?.();
    server.close();
  }
});

test('Protected backend routes enforce X-API-Key header', async () => {
  const { server, baseUrl } = await startTestServer();
  try {
    const res = await fetch(`${baseUrl}/seller/V1/test`);
    assert.equal(res.status, 403);
    const body = await res.json();
    assert.match(String(body.message || ''), /api key/i);
  } finally {
    server.closeAllConnections?.();
    server.close();
  }
});

test('Malformed JSON body returns structured 400 error instead of 500', async () => {
  const { server, baseUrl } = await startTestServer();
  try {
    const res = await fetch(`${baseUrl}/payment/webhook`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: '{"broken": ',
    });
    assert.equal(res.status, 400);
    const body = await res.json();
    assert.equal(body.error, 'Format JSON tidak valid');
  } finally {
    server.closeAllConnections?.();
    server.close();
  }
});

test('validateRequest middleware rejects invalid payloads with 400 and passes valid payloads', () => {
  const middleware = validateRequest({
    body: z.object({
      email: z.string().email(),
      qty: z.number().int().positive(),
    }),
  });

  // Invalid case
  let statusCode = 200;
  let jsonBody: any = null;
  let nextCalled = false;
  middleware(
    { body: { email: 'not-an-email', qty: -1 }, query: {}, params: {} } as any,
    {
      status(code: number) {
        statusCode = code;
        return this;
      },
      json(payload: any) {
        jsonBody = payload;
        return this;
      },
    } as any,
    () => {
      nextCalled = true;
    }
  );
  assert.equal(nextCalled, false);
  assert.equal(statusCode, 400);
  assert.ok(jsonBody?.details?.email);
  assert.ok(jsonBody?.details?.qty);

  // Valid case
  nextCalled = false;
  middleware(
    { body: { email: 'buyer@cihuy.store', qty: 2 }, query: {}, params: {} } as any,
    {} as any,
    () => {
      nextCalled = true;
    }
  );
  assert.equal(nextCalled, true);
});

test('Zod checkout & dispute schemas enforce required fields and valid bounds', async () => {
  const { orderSchemas, disputeSchemas, authSchemas } = require('../api/validators/schemas');
  const badOrder = orderSchemas.checkoutBody.safeParse({ itemsToCheckout: [], paymentMethod: 'cash' });
  assert.equal(badOrder.success, false);

  const okOrder = orderSchemas.checkoutBody.safeParse({
    itemsToCheckout: [{ productId: 'prod-1', qty: 2 }],
    paymentMethod: 'balance',
    voucherCode: 'CIHUYLOKAL',
    useLoyaltyCoins: 500,
  });
  assert.equal(okOrder.success, true);

  const badDispute = disputeSchemas.createDisputeBody.safeParse({
    order_id: 'not-uuid',
    reason_category: 'damaged_item',
    description: 'short',
  });
  assert.equal(badDispute.success, false);

  const badPin = authSchemas.changePinBody.safeParse({ new_pin: 'abc' });
  assert.equal(badPin.success, false);
});

test('No user_pin_plain or seller_pin_plain code references remain in backend-admin/api', async () => {
  const fs = require('fs');
  const path = require('path');
  const apiDir = path.resolve(__dirname, '../api');
  const offenders: string[] = [];

  function walk(dir: string) {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) walk(full);
      else if (/\.(ts|js)$/.test(entry.name)) {
        const content = fs.readFileSync(full, 'utf8');
        if (content.includes('user_pin_plain') || content.includes('seller_pin_plain')) {
          offenders.push(full);
        }
      }
    }
  }
  walk(apiDir);
  assert.deepEqual(offenders, []);
});

test('Stage 2-3 private routes fail closed (401) when unauthenticated', async () => {
  const { server, baseUrl } = await startTestServer();
  try {
    const [dRes, nRes, wRes] = await Promise.all([
      fetch(`${baseUrl}/disputes`),
      fetch(`${baseUrl}/notifications`),
      fetch(`${baseUrl}/growth/wishlist`),
    ]);
    assert.equal(dRes.status, 401);
    assert.equal(nRes.status, 401);
    assert.equal(wRes.status, 401);
  } finally {
    server.closeAllConnections?.();
    server.close();
  }
});

test.after(() => {
  setImmediate(() => process.exit(0));
});

