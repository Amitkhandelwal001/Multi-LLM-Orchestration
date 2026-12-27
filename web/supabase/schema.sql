-- Run once in the Supabase dashboard: SQL Editor > New query > paste > Run.
-- Only the web server (secret key) can use these tables: row level security is on, with no policies.

create table public.conversations (
  id uuid primary key default gen_random_uuid(),
  user_id text not null, -- Clerk user id
  title text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (id, user_id)
);
create index conversations_by_user on public.conversations (user_id, updated_at desc);

-- One row per question, with every answer it got
create table public.turns (
  id bigint generated always as identity primary key,
  conversation_id uuid not null,
  user_id text not null,
  question text not null,
  mode text not null check (mode in ('both', 'openai', 'nemotron')),
  answers jsonb not null, -- {"openai": {"text": "...", "error": "..."}, "nemotron": {...}, "final": {...}}
  created_at timestamptz not null default now(),
  foreign key (conversation_id, user_id) references public.conversations (id, user_id) on delete cascade
);
create index turns_by_conversation on public.turns (conversation_id, user_id, id desc);

-- user_id '*' counts all users together
create table public.daily_usage (
  user_id text not null,
  day date not null,
  count integer not null,
  primary key (user_id, day)
);

alter table public.conversations enable row level security;
alter table public.turns enable row level security;
alter table public.daily_usage enable row level security;
revoke all on public.conversations, public.turns, public.daily_usage from anon, authenticated;
grant select, insert, update, delete on public.conversations, public.turns, public.daily_usage to service_role;

-- Keeps the latest chat at the top of the list
create function public.touch_conversation() returns trigger
language plpgsql set search_path = '' as $$
begin
  update public.conversations set updated_at = now() where id = new.conversation_id;
  return null;
end $$;
create trigger touch_conversation after insert on public.turns
  for each row execute function public.touch_conversation();

-- Uses one question. Returns how many the user has left today (UTC), or null if a limit is reached.
create function public.use_question(p_user_id text, p_user_limit integer, p_total_limit integer) returns integer
language plpgsql set search_path = '' as $$
declare
  today date := (now() at time zone 'utc')::date;
  used integer;
begin
  insert into public.daily_usage as u values (p_user_id, today, 1)
    on conflict (user_id, day) do update set count = u.count + 1 where u.count < p_user_limit
    returning u.count into used;
  if used is null then return null; end if;

  insert into public.daily_usage as u values ('*', today, 1)
    on conflict (user_id, day) do update set count = u.count + 1 where u.count < p_total_limit;
  if not found then
    update public.daily_usage set count = count - 1 where user_id = p_user_id and day = today;
    return null;
  end if;

  return p_user_limit - used;
end $$;
revoke execute on function public.use_question(text, integer, integer) from public, anon, authenticated;
grant execute on function public.use_question(text, integer, integer) to service_role;
