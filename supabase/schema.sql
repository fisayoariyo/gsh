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

-- Community members use Supabase Auth. All dates for check-ins use UTC.
create table if not exists public.motion_profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  name text not null check (char_length(name) between 1 and 60),
  goal text not null check (char_length(goal) between 1 and 240),
  list_opt_in boolean not null default false
);
create table if not exists public.motion_wall (
  id bigint generated always as identity primary key,
  author uuid not null references public.motion_profiles(id) on delete cascade,
  body text not null check (char_length(body) between 1 and 1000),
  day date not null default (now() at time zone 'utc')::date,
  created_at timestamptz not null default now(),
  unique(author,day)
);
create table if not exists public.motion_chat (
  id bigint generated always as identity primary key,
  author uuid not null references public.motion_profiles(id) on delete cascade,
  body text not null check (char_length(body) between 1 and 500),
  created_at timestamptz not null default now()
);
alter table public.motion_profiles enable row level security;
alter table public.motion_wall enable row level security;
alter table public.motion_chat enable row level security;
revoke all on public.motion_profiles, public.motion_wall, public.motion_chat from anon, authenticated;
grant select on public.motion_profiles, public.motion_wall, public.motion_chat to authenticated;
drop policy if exists motion_profiles_read on public.motion_profiles;
drop policy if exists motion_wall_read on public.motion_wall;
drop policy if exists motion_chat_read on public.motion_chat;
create policy motion_profiles_read on public.motion_profiles for select to authenticated using (true);
create policy motion_wall_read on public.motion_wall for select to authenticated using (true);
create policy motion_chat_read on public.motion_chat for select to authenticated using (true);

create or replace function public.motion_save_profile(p_name text,p_goal text,p_opt_in boolean)
returns void language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then raise exception 'Sign in required'; end if;
  insert into motion_profiles(id,name,goal,list_opt_in)
  values(auth.uid(),trim(p_name),trim(p_goal),coalesce(p_opt_in,false))
  on conflict(id) do update set name=excluded.name,goal=excluded.goal,list_opt_in=excluded.list_opt_in;
end;
$$;
create or replace function public.motion_check_in(p_body text)
returns void language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then raise exception 'Sign in required'; end if;
  insert into motion_wall(author,body) values(auth.uid(),trim(p_body));
end;
$$;
create or replace function public.motion_send_chat(p_body text)
returns void language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then raise exception 'Sign in required'; end if;
  if exists(select 1 from motion_chat where author=auth.uid() and created_at > now()-interval '2 seconds')
    then raise exception 'Please wait before sending another message'; end if;
  insert into motion_chat(author,body) values(auth.uid(),trim(p_body));
end;
$$;
create or replace function public.motion_list()
returns table(id uuid,name text,streak bigint)
language sql security definer set search_path = public as $$
  with days as (
    select w.author,w.day, max(w.day) over(partition by w.author) as latest, row_number() over(partition by w.author order by w.day desc) as n
    from motion_wall w
  ), streaks as (
    select author, count(*) as streak from days
    where day + (n::integer - 1) = latest and latest >= (now() at time zone 'utc')::date - 1
    group by author
  )
  select p.id,p.name,coalesce(s.streak,0) from motion_profiles p
  left join streaks s on s.author=p.id
  where p.list_opt_in and coalesce(s.streak,0)>=3
  order by p.name,p.id;
$$;
revoke all on function public.motion_save_profile(text,text,boolean), public.motion_check_in(text), public.motion_send_chat(text), public.motion_list() from public, anon;
grant execute on function public.motion_save_profile(text,text,boolean), public.motion_check_in(text), public.motion_send_chat(text), public.motion_list() to authenticated;
