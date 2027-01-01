-- Run in the Supabase SQL editor before enabling the Vercel API.
create table if not exists public.motion_members (
  id bigint generated always as identity primary key,
  email text not null unique,
  name text not null,
  country text not null,
  role text not null check (role in ('member','mentor','both')),
  consent_at timestamptz not null default now()
);
create table if not exists public.motion_answers (
  id bigint generated always as identity primary key,
  name text not null,
  answer text not null,
  week integer not null,
  approved boolean not null default false,
  created_at timestamptz not null default now()
);
create table if not exists public.motion_rate_limits (
  client_hash text not null,
  bucket bigint not null,
  hits integer not null default 1,
  primary key (client_hash, bucket)
);
alter table public.motion_members enable row level security;
alter table public.motion_answers enable row level security;
alter table public.motion_rate_limits enable row level security;
revoke all on public.motion_members, public.motion_answers, public.motion_rate_limits from anon, authenticated;
grant all on public.motion_members, public.motion_answers, public.motion_rate_limits to service_role;
grant usage, select on all sequences in schema public to service_role;

create or replace function public.motion_allow_request(p_client_hash text)
returns boolean language plpgsql set search_path = public as $$
declare
  current_bucket bigint := floor(extract(epoch from now()) / 600);
  total integer;
begin
  insert into motion_rate_limits as limits (client_hash,bucket,hits)
  values (p_client_hash,current_bucket,1)
  on conflict (client_hash,bucket) do update set hits = limits.hits + 1
  returning hits into total;
  return total <= 30;
end;
$$;
revoke all on function public.motion_allow_request(text) from public, anon, authenticated;
grant execute on function public.motion_allow_request(text) to service_role;
