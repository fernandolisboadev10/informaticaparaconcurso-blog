import { makeHotmartHandler } from '../../supabase/functions/hotmart-student-webhook/handler.mjs';
import { database } from '../../src/server/practice-database.mjs';

export default {
  fetch: makeHotmartHandler({
    secret: process.env.HOTMART_PRACTICE_HOTTOK?.trim(),
    productId: process.env.HOTMART_PRACTICE_PRODUCT_ID?.trim(),
    offerCode: process.env.HOTMART_PRACTICE_OFFER_CODE?.trim(),
    lifetimeAccess: true,
    includeReference: true,
    record: async ({ p_event_id, p_transaction, p_state, p_email, p_reference }) => {
      const [row] = await database()('select practice_private.record_checkout_event($1,$2,$3,$4,$5) as result',
        [p_event_id, p_transaction, p_state, p_email, p_reference]);
      return row.result;
    },
  }),
};
