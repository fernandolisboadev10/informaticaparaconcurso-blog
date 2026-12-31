import { createHash, timingSafeEqual } from 'node:crypto';

const TERMINAL_EVENTS = new Set(['PURCHASE_CANCELED', 'PURCHASE_REFUNDED', 'PURCHASE_CHARGEBACK']);
const IDENTIFIER = /^[A-Za-z0-9_-]{1,128}$/;
const MAX_BYTES = 64 * 1024;

function sameSecret(expected, actual) {
  if (!actual) return false;
  const digest = (value) => createHash('sha256').update(value, 'utf8').digest();
  return timingSafeEqual(digest(expected), digest(actual));
}

async function jsonBody(request) {
  if (
    request.headers.get('content-type')?.split(';', 1)[0].trim().toLowerCase() !== 'application/json' ||
    Number(request.headers.get('content-length')) > MAX_BYTES
  ) throw new Error('invalid_body');
  const reader = request.body?.getReader();
  if (!reader) throw new Error('missing_body');
  const decoder = new TextDecoder('utf-8', { fatal: true });
  let total = 0;
  let text = '';
  try {
    for (;;) {
      const { value, done } = await reader.read();
      if (done) break;
      total += value.byteLength;
      if (total > MAX_BYTES) {
        await reader.cancel();
        throw new Error('body_too_large');
      }
      text += decoder.decode(value, { stream: true });
    }
    return JSON.parse(text + decoder.decode());
  } finally {
    reader.releaseLock();
  }
}

export function makeHotmartHandler({ secret, productUcode, productId, accessDays, lifetimeAccess = false, offerCode, includeReference = false, record, now = Date.now }) {
  const lifetime = Number(accessDays);
  const acceptsUcode = IDENTIFIER.test(productUcode ?? '');
  const acceptsId = typeof productId === 'string' && /^[1-9][0-9]{0,14}$/.test(productId);
  return async (request) => {
    if (request.method !== 'POST') return new Response(null, { status: 405, headers: { Allow: 'POST' } });
    const validAccess = lifetimeAccess
      ? IDENTIFIER.test(offerCode ?? '')
      : Number.isInteger(lifetime) && lifetime >= 1 && lifetime <= 3650;
    if (!secret || (!acceptsUcode && !acceptsId) || !validAccess) {
      return Response.json({ error: 'webhook_unconfigured' }, { status: 503 });
    }
    if (!sameSecret(secret, request.headers.get('X-HOTMART-HOTTOK'))) {
      return Response.json({ error: 'unauthorized' }, { status: 401 });
    }

    const payload = await jsonBody(request).catch(() => null);
    if (payload?.version !== '2.0.0' || typeof payload.event !== 'string') {
      return Response.json({ error: 'invalid_event' }, { status: 400 });
    }
    const approved = ['PURCHASE_APPROVED', 'PURCHASE_COMPLETE'].includes(payload.event);
    const product = payload.data?.product;
    const matchesProduct = (!acceptsUcode || product?.ucode === productUcode) &&
      (!acceptsId || (Number.isSafeInteger(product?.id) && String(product.id) === productId));
    if (!matchesProduct || (!approved && !TERMINAL_EVENTS.has(payload.event))) {
      return new Response(null, { status: 204 });
    }

    const purchase = payload.data.purchase;
    const incomingOffer = purchase?.offer?.code;
    if (offerCode && (approved || incomingOffer) && incomingOffer !== offerCode) {
      return new Response(null, { status: 204 });
    }
    const transaction = purchase?.transaction;
    if (typeof transaction !== 'string' || !IDENTIFIER.test(transaction) ||
      typeof payload.id !== 'string' || !IDENTIFIER.test(payload.id)) {
      return Response.json({ error: 'invalid_reference' }, { status: 400 });
    }

    let email = null;
    let expiresAt = null;
    if (approved) {
      if (!['APPROVED', 'COMPLETE'].includes(purchase.status)) return new Response(null, { status: 204 });
      email = typeof payload.data.buyer?.email === 'string' ? payload.data.buyer.email.trim().toLowerCase() : '';
      const timestamp = purchase.approved_date;
      const price = purchase.full_price ?? purchase.price;
      if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ||
        price?.currency_value !== 'BRL' || !Number.isFinite(price?.value) || price.value <= 0 ||
        !Number.isSafeInteger(timestamp) || timestamp <= 0 || timestamp > now() + 300_000) {
        return Response.json({ error: 'invalid_purchase' }, { status: 422 });
      }
      if (!lifetimeAccess) expiresAt = new Date(timestamp + lifetime * 86_400_000).toISOString();
    }

    try {
      const result = await record({
        p_event_id: payload.id, p_transaction: transaction,
        p_state: approved ? 'approved' : 'revoked', p_email: email, p_expires_at: expiresAt,
        ...(includeReference && {
          p_reference: typeof purchase?.origin?.sck === 'string' ? purchase.origin.sck : null,
        }),
      });
      return Response.json({ status: result });
    } catch {
      return Response.json({ error: 'try_again' }, { status: 503 });
    }
  };
}
