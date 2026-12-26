begin;

create schema practice_private;
revoke all on schema practice_private from public;

create table practice_private.questions (
  id text primary key,
  category text not null,
  title text not null,
  href text not null check (href ~ '^/[a-z0-9-]+/$'),
  format text not null check (format in ('ce', 'mc')),
  prompt text not null,
  options jsonb not null check (jsonb_typeof(options) = 'array' and jsonb_array_length(options) between 2 and 6),
  correct_index integer not null check (correct_index >= 0 and correct_index < jsonb_array_length(options)),
  explanation text not null
);

create table practice_private.purchases (
  transaction_code text primary key,
  buyer_email text,
  state text not null check (state in ('approved', 'revoked')),
  check (state = 'revoked' or buyer_email is not null)
);

create index practice_purchases_buyer on practice_private.purchases (buyer_email)
  where state = 'approved';

create table practice_private.events (
  id text primary key,
  transaction_code text not null,
  received_at timestamptz not null default now()
);

create table practice_private.progress (
  email text not null,
  question_id text not null references practice_private.questions(id),
  last_correct boolean not null,
  primary key (email, question_id)
);

create table practice_private.login_links (
  email text primary key,
  token_hash text not null unique,
  sent_at timestamptz not null default now(),
  expires_at timestamptz not null
);

create table practice_private.sessions (
  token_hash text primary key,
  email text not null,
  expires_at timestamptz not null
);

create function practice_private.record_hotmart_event(p_event_id text, p_transaction text, p_state text, p_email text)
returns text language plpgsql security definer set search_path = ''
as $$
begin
  if p_event_id is null or p_event_id !~ '^[a-zA-Z0-9_-]{1,128}$'
    or p_transaction is null or p_transaction !~ '^[a-zA-Z0-9_-]{1,128}$'
    or p_state is null or p_state not in ('approved', 'revoked')
    or (p_state = 'approved' and coalesce(trim(p_email), '') = '')
  then
    raise exception 'invalid_practice_event' using errcode = '22023';
  end if;

  insert into practice_private.events(id, transaction_code)
  values (p_event_id, p_transaction) on conflict (id) do nothing;
  if not found then return 'duplicate'; end if;

  -- Revogação é definitiva para esta transação, inclusive com eventos fora de ordem.
  insert into practice_private.purchases as purchase(transaction_code, buyer_email, state)
  values (p_transaction, case when p_state = 'approved' then lower(trim(p_email)) end, p_state)
  on conflict (transaction_code) do update
    set state = 'revoked', buyer_email = null
    where excluded.state = 'revoked' and purchase.state = 'approved';
  return 'recorded';
end;
$$;

create function practice_private.has_access(p_email text)
returns boolean language sql stable set search_path = ''
as $$
  select exists (
    select 1 from practice_private.purchases
    where buyer_email = p_email and state = 'approved'
  );
$$;

create function practice_private.practice_dashboard(p_email text)
returns jsonb language sql stable set search_path = ''
as $$
  select case when practice_private.has_access(p_email) then jsonb_build_object(
    'hasAccess', true,
    'total', (select count(*) from practice_private.questions),
    'answered', (select count(*) from practice_private.progress where email = p_email),
    'correct', (select count(*) from practice_private.progress where email = p_email and last_correct)
  ) else jsonb_build_object('hasAccess', false) end;
$$;

create function practice_private.practice_start(p_email text, p_category text, p_format text, p_size integer, p_review boolean)
returns jsonb language plpgsql stable set search_path = ''
as $$
begin
  if not practice_private.has_access(p_email) then
    raise exception 'practice_access_required' using errcode = '42501';
  end if;
  if p_size is null or p_size not in (5, 10, 20) or (p_format is not null and p_format not in ('ce', 'mc')) then
    raise exception 'invalid_practice_filters' using errcode = '22023';
  end if;

  return (
    select coalesce(jsonb_agg(jsonb_build_object(
      'id', picked.id, 'prompt', picked.prompt, 'options', picked.options,
      'category', picked.category, 'format', picked.format,
      'title', picked.title, 'href', picked.href
    ) order by picked.position), '[]'::jsonb)
    from (
      select q.*, random() as position
      from practice_private.questions q
      left join practice_private.progress p on p.question_id = q.id and p.email = p_email
      where (p_category is null or q.category = p_category)
        and (p_format is null or q.format = p_format)
        and (p_review is not true or p.last_correct is false)
      order by position
      limit p_size
    ) picked
  );
end;
$$;

create function practice_private.practice_answer(p_email text, p_question_id text, p_choice integer)
returns jsonb language plpgsql set search_path = ''
as $$
declare
  q practice_private.questions%rowtype;
  v_correct boolean;
begin
  if not practice_private.has_access(p_email) then
    raise exception 'practice_access_required' using errcode = '42501';
  end if;
  select * into q from practice_private.questions where id = p_question_id;
  if not found or p_choice is null or p_choice < 0 or p_choice >= jsonb_array_length(q.options) then
    raise exception 'invalid_practice_answer' using errcode = '22023';
  end if;
  v_correct := q.correct_index = p_choice;
  insert into practice_private.progress(email, question_id, last_correct)
  values (p_email, q.id, v_correct)
  on conflict (email, question_id) do update set last_correct = excluded.last_correct;
  return jsonb_build_object('correct', v_correct, 'correctIndex', q.correct_index, 'explanation', q.explanation);
end;
$$;

revoke all on all functions in schema practice_private from public;

commit;
