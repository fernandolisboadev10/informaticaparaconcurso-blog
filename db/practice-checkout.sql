begin;

create table if not exists practice_private.checkout_sessions (
  id text primary key,
  email text not null references practice_private.accounts(email),
  created_at timestamptz not null default now(),
  transaction_code text unique
);

create or replace function practice_private.record_checkout_event(
  p_event_id text, p_transaction text, p_state text, p_email text, p_reference text
)
returns text language plpgsql set search_path = ''
as $$
declare
  checkout practice_private.checkout_sessions%rowtype;
  result text;
begin
  if p_state <> 'approved' then
    return practice_private.record_hotmart_event(p_event_id, p_transaction, p_state, p_email);
  end if;

  if p_reference is null or p_reference !~ '^bq-[a-zA-Z0-9_-]{43}$' then
    return 'unlinked_checkout';
  end if;

  select * into checkout from practice_private.checkout_sessions
  where id = substr(p_reference, 4)
  for update;
  if not found or checkout.email is distinct from lower(trim(p_email))
    or (checkout.transaction_code is not null and checkout.transaction_code <> p_transaction)
    or exists (
      select 1 from practice_private.checkout_sessions
      where transaction_code = p_transaction and id <> checkout.id
    )
  then
    return 'unlinked_checkout';
  end if;

  result := practice_private.record_hotmart_event(p_event_id, p_transaction, p_state, p_email);
  update practice_private.checkout_sessions
  set transaction_code = p_transaction
  where id = checkout.id;
  return result;
end;
$$;

revoke all on function practice_private.record_checkout_event(text, text, text, text, text) from public;

commit;
