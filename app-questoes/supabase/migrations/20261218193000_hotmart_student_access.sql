create table student_private.hotmart_purchases (
  transaction_code text primary key,
  buyer_email text,
  user_id uuid references auth.users(id) on delete set null,
  state text not null check (state in ('approved', 'revoked')),
  expires_at timestamptz,
  check (state = 'revoked' or (buyer_email is not null and expires_at is not null))
);

create index hotmart_purchases_email_idx on student_private.hotmart_purchases (buyer_email)
  where state = 'approved' and user_id is null;
create index hotmart_purchases_user_idx on student_private.hotmart_purchases (user_id)
  where state = 'approved';

create table student_private.hotmart_events (
  event_id text primary key,
  transaction_code text not null,
  state text not null check (state in ('approved', 'revoked')),
  received_at timestamptz not null default now()
);

alter table student_private.hotmart_purchases enable row level security;
alter table student_private.hotmart_events enable row level security;

-- Only the worker's server credential can record a validated event.
create function public.student_hotmart_event(
  p_event_id text, p_transaction text, p_state text, p_email text, p_expires_at timestamptz
)
returns text
language plpgsql security definer set search_path = ''
as $$
begin
  if p_event_id is null or p_event_id !~ '^[a-zA-Z0-9_-]{1,128}$'
    or p_transaction is null or p_transaction !~ '^[a-zA-Z0-9_-]{1,128}$'
    or p_state is null or p_state not in ('approved', 'revoked')
    or (p_state = 'approved' and (p_email is null or p_expires_at is null))
  then
    raise exception 'invalid_hotmart_event' using errcode = '22023';
  end if;

  insert into student_private.hotmart_events(event_id, transaction_code, state)
  values (p_event_id, p_transaction, p_state)
  on conflict (event_id) do nothing;
  if not found then return 'duplicate'; end if;

  insert into student_private.hotmart_purchases(transaction_code, buyer_email, state, expires_at)
  values (
    p_transaction,
    case when p_state = 'approved' then lower(trim(p_email)) end,
    p_state,
    case when p_state = 'approved' then p_expires_at end
  )
  on conflict (transaction_code) do update set state = 'revoked'
    where excluded.state = 'revoked' and hotmart_purchases.state = 'approved';

  return 'recorded';
end;
$$;

revoke all on function public.student_hotmart_event(text, text, text, text, timestamptz)
  from public, anon, authenticated;
grant execute on function public.student_hotmart_event(text, text, text, text, timestamptz)
  to service_role;

create or replace function student_private.has_access(p_user uuid)
returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1 from student_private.grants as grant_row
    where grant_row.user_id = p_user and grant_row.revoked_at is null
      and grant_row.granted_at <= now()
      and (grant_row.expires_at is null or grant_row.expires_at > now())
  ) or exists (
    select 1 from student_private.hotmart_purchases as purchase
    where purchase.user_id = p_user and purchase.state = 'approved'
      and purchase.expires_at > now()
  );
$$;

create or replace function public.student_dashboard()
returns jsonb
language plpgsql volatile security definer set search_path = ''
as $$
declare
  v_user uuid := auth.uid();
begin
  if v_user is null then return jsonb_build_object('hasAccess', false); end if;

  -- The account, once verified, owns the purchase even if its email changes later.
  update student_private.hotmart_purchases as purchase
    set user_id = v_user
    from auth.users as student
    where student.id = v_user and student.email_confirmed_at is not null
      and purchase.buyer_email = lower(trim(student.email))
      and purchase.user_id is null and purchase.state = 'approved'
      and purchase.expires_at > now();

  if not student_private.has_access(v_user) then
    return jsonb_build_object('hasAccess', false);
  end if;

  return (
    select jsonb_build_object(
      'hasAccess', true, 'total', count(*), 'answered', count(p.question_id),
      'correct', count(p.question_id) filter (where p.last_correct),
      'errors', count(p.question_id) filter (where not p.last_correct)
    )
    from student_private.questions q
    left join student_private.progress p on p.question_id = q.id and p.user_id = v_user
    where q.enabled
  );
end;
$$;
