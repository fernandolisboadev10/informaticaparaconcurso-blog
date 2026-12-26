-- Adds an auditable owner/admin path for granting complimentary practice access.
-- A NULL expires_at represents lifetime access. revoked_at can revoke the grant.
create table if not exists practice_private.manual_grants (
  email text primary key check (email = lower(trim(email))),
  granted_at timestamptz not null default now(),
  granted_by text not null,
  reason text not null,
  expires_at timestamptz,
  revoked_at timestamptz
);

create or replace function practice_private.has_access(p_email text)
returns boolean language sql stable set search_path = ''
as $$
  select exists (
    select 1 from practice_private.purchases
    where buyer_email = p_email and state = 'approved'
  ) or exists (
    select 1 from practice_private.manual_grants
    where email = lower(trim(p_email))
      and revoked_at is null
      and granted_at <= now()
      and (expires_at is null or expires_at > now())
  );
$$;

revoke all on table practice_private.manual_grants from public;
revoke all on function practice_private.has_access(text) from public;
