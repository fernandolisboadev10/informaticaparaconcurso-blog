import assert from 'node:assert/strict';
import test from 'node:test';
import { makeHotmartHandler } from './handler.mjs';

const now = Date.UTC(2026, 11, 18, 18);
const secret = 'test-hottok';
const productUcode = 'test-product';

const fixture = (event = 'PURCHASE_APPROVED') => ({
  version: '2.0.0',
  event,
  id: 'event-1',
  data: {
    product: { ucode: productUcode },
    buyer: { email: ' Test@example.com ' },
    purchase: {
      transaction: 'HP123',
      status: 'APPROVED',
      approved_date: now,
      full_price: { currency_value: 'BRL', value: 39.9 },
    },
  },
});

function request(payload, token = secret) {
  return new Request('https://example.test/functions/v1/hotmart-student-webhook', {
    method: 'POST', headers: { 'Content-Type': 'application/json', 'X-HOTMART-HOTTOK': token },
    body: JSON.stringify(payload),
  });
}

test('only a verified payment for this product grants access', async () => {
  const calls = [];
  const handler = makeHotmartHandler({
    secret, productUcode, accessDays: '365', now: () => now,
    record: async (event) => { calls.push(event); return 'recorded'; },
  });
  assert.equal((await handler(request(fixture(), 'wrong'))).status, 401);
  const otherProduct = fixture();
  otherProduct.data.product.ucode = 'another-product';
  assert.equal((await handler(request(otherProduct))).status, 204);
  assert.equal((await handler(request(fixture('PURCHASE_BILLET_PRINTED')))).status, 204);
  const pending = fixture();
  pending.data.purchase.status = 'WAITING_PAYMENT';
  assert.equal((await handler(request(pending))).status, 204);
  const free = fixture();
  free.data.purchase.full_price.value = 0;
  assert.equal((await handler(request(free))).status, 422);
  assert.equal(calls.length, 0);
  assert.equal((await handler(request(fixture()))).status, 200);
  assert.deepEqual(calls, [{
    p_event_id: 'event-1', p_transaction: 'HP123', p_state: 'approved', p_email: 'test@example.com',
    p_expires_at: '2027-12-18T18:00:00.000Z',
  }]);
});

test('revocation can be processed without retaining buyer data and a database failure is retriable', async () => {
  const refund = fixture('PURCHASE_REFUNDED');
  delete refund.data.buyer;
  const config = { secret, productUcode, accessDays: '365', now: () => now };
  const handler = makeHotmartHandler({
    ...config,
    record: async (event) => {
      assert.equal(event.p_state, 'revoked');
      assert.equal(event.p_email, null);
      assert.equal(event.p_expires_at, null);
      return 'recorded';
    },
  });
  assert.equal((await handler(request(refund))).status, 200);
  const unavailable = makeHotmartHandler({ ...config, record: async () => { throw new Error('sensitive'); } });
  const response = await unavailable(request(refund));
  assert.equal(response.status, 503);
  assert.deepEqual(await response.json(), { error: 'try_again' });
});

test('lifetime access requires the configured offer and writes no expiry date', async () => {
  const captured = [];
  const config = {
    secret, productUcode, now: () => now, lifetimeAccess: true,
    record: async (event) => { captured.push(event); return 'recorded'; },
  };
  assert.equal((await makeHotmartHandler(config)(request(fixture()))).status, 503);
  const handler = makeHotmartHandler({ ...config, offerCode: 'practice-999' });
  const payload = fixture();
  assert.equal((await handler(request(payload))).status, 204);
  payload.data.purchase.offer = { code: 'other-offer' };
  assert.equal((await handler(request(payload))).status, 204);
  payload.data.purchase.offer = { code: 'practice-999' };
  payload.data.purchase.full_price.value = 9.99;
  assert.equal((await handler(request(payload))).status, 200);
  assert.equal(captured.length, 1);
  assert.equal(captured[0].p_expires_at, null);
  assert.equal(captured[0].p_email, 'test@example.com');
  assert.equal((await handler(request(fixture('PURCHASE_CHARGEBACK')))).status, 200);
  assert.equal(captured[1].p_state, 'revoked');
});
