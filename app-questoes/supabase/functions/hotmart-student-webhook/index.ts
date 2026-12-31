import { createClient } from 'npm:@supabase/supabase-js@2';
import { makeHotmartHandler } from './handler.mjs';

const url = Deno.env.get('SUPABASE_URL');
const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
const admin = url && serviceKey
  ? createClient(url, serviceKey, { auth: { persistSession: false, autoRefreshToken: false } })
  : null;

Deno.serve(makeHotmartHandler({
  secret: Deno.env.get('HOTMART_STUDENT_HOTTOK'),
  productUcode: Deno.env.get('HOTMART_STUDENT_PRODUCT_UCODE'),
  accessDays: Deno.env.get('HOTMART_STUDENT_ACCESS_DAYS'),
  record: async (event: Record<string, unknown>) => {
    if (!admin) throw new Error('supabase_unconfigured');
    const { data, error } = await admin.rpc('student_hotmart_event', event);
    if (error) throw error;
    return data;
  },
}));
