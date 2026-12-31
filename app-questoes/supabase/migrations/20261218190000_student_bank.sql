create schema student_private;
revoke all on schema student_private from public, anon, authenticated;

create table student_private.questions (
  id text primary key,
  module text not null check (module in ('sistemas', 'documentos', 'redes', 'informacoes', 'seguranca')),
  number integer not null check (number > 0),
  source text not null,
  page integer not null check (page > 0),
  prompt text not null check (length(prompt) > 0),
  options jsonb not null check (jsonb_typeof(options) = 'array' and jsonb_array_length(options) between 2 and 5),
  correct_index integer not null check (correct_index >= 0 and correct_index < jsonb_array_length(options)),
  explanation text not null check (length(explanation) > 0),
  enabled boolean not null default false,
  unique (module, number)
);

create table student_private.grants (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  provider text not null check (provider in ('manual', 'hotmart')),
  reference text not null,
  granted_at timestamptz not null default now(),
  expires_at timestamptz,
  revoked_at timestamptz,
  unique (provider, reference)
);
create index student_grants_user_idx on student_private.grants (user_id) where revoked_at is null;

create table student_private.progress (
  user_id uuid not null references auth.users(id) on delete cascade,
  question_id text not null references student_private.questions(id),
  last_choice integer not null,
  last_correct boolean not null,
  answered_at timestamptz not null default now(),
  primary key (user_id, question_id)
);

alter table student_private.questions enable row level security;
alter table student_private.grants enable row level security;
alter table student_private.progress enable row level security;

create function student_private.has_access(p_user uuid)
returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1 from student_private.grants as grant_row
    where grant_row.user_id = p_user and grant_row.revoked_at is null
      and grant_row.granted_at <= now()
      and (grant_row.expires_at is null or grant_row.expires_at > now())
  );
$$;
revoke all on function student_private.has_access(uuid) from public, anon, authenticated;

create function public.student_dashboard()
returns jsonb
language plpgsql stable security definer set search_path = ''
as $$
declare
  v_user uuid := auth.uid();
begin
  if v_user is null or not student_private.has_access(v_user) then
    return jsonb_build_object('hasAccess', false);
  end if;

  return (
    select jsonb_build_object(
      'hasAccess', true,
      'total', count(*),
      'answered', count(p.question_id),
      'correct', count(p.question_id) filter (where p.last_correct),
      'errors', count(p.question_id) filter (where not p.last_correct)
    )
    from student_private.questions q
    left join student_private.progress p on p.question_id = q.id and p.user_id = v_user
    where q.enabled
  );
end;
$$;

create function public.student_next_question(p_module text default null, p_review boolean default false)
returns jsonb
language plpgsql stable security definer set search_path = ''
as $$
declare
  v_user uuid := auth.uid();
begin
  if v_user is null or not student_private.has_access(v_user) then
    raise exception 'student_access_required' using errcode = '42501';
  end if;

  return (
    select jsonb_build_object(
      'id', q.id, 'module', q.module, 'prompt', q.prompt, 'options', q.options, 'source', q.source
    )
    from student_private.questions q
    left join student_private.progress p on p.question_id = q.id and p.user_id = v_user
    where q.enabled and (p_module is null or q.module = p_module)
      and (not p_review or p.last_correct is false)
    order by p.answered_at nulls first, q.id
    limit 1
  );
end;
$$;

create function public.student_answer(p_question_id text, p_choice integer)
returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  v_user uuid := auth.uid();
  v_question student_private.questions%rowtype;
  v_correct boolean;
begin
  if v_user is null or not student_private.has_access(v_user) then
    raise exception 'student_access_required' using errcode = '42501';
  end if;

  select * into v_question from student_private.questions
    where id = p_question_id and enabled;
  if not found or p_choice is null or p_choice < 0 or p_choice >= jsonb_array_length(v_question.options) then
    raise exception 'invalid_answer' using errcode = '22023';
  end if;

  v_correct := p_choice = v_question.correct_index;
  insert into student_private.progress (user_id, question_id, last_choice, last_correct)
  values (v_user, v_question.id, p_choice, v_correct)
  on conflict (user_id, question_id) do update set
    last_choice = excluded.last_choice, last_correct = excluded.last_correct,
    answered_at = excluded.answered_at;

  return jsonb_build_object(
    'correct', v_correct, 'correctIndex', v_question.correct_index, 'explanation', v_question.explanation
  );
end;
$$;

revoke all on function public.student_dashboard() from public, anon, authenticated;
revoke all on function public.student_next_question(text, boolean) from public, anon, authenticated;
revoke all on function public.student_answer(text, integer) from public, anon, authenticated;
grant execute on function public.student_dashboard() to authenticated;
grant execute on function public.student_next_question(text, boolean) to authenticated;
grant execute on function public.student_answer(text, integer) to authenticated;
