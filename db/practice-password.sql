begin;

create table if not exists practice_private.accounts (
  email text primary key,
  password_hash text not null
);

create table if not exists practice_private.login_attempts (
  email text primary key references practice_private.accounts(email) on delete cascade,
  attempts integer not null check (attempts > 0),
  window_started_at timestamptz not null
);

commit;
