-- profiles: public card info
create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  name text not null check (char_length(name) between 1 and 40),
  brief text not null default '' check (char_length(brief) <= 140),
  tags text[] not null default '{}',
  emoji text not null default '🫖',
  created_at timestamptz not null default now()
);

-- private contact, only visible to self and mutual matches
create table public.contacts (
  user_id uuid primary key references public.profiles(id) on delete cascade,
  whatsapp text check (whatsapp ~ '^[0-9+ ]{6,20}$')
);

create table public.posts (
  id bigint generated always as identity primary key,
  author_id uuid not null default auth.uid() references public.profiles(id) on delete cascade,
  body text not null check (char_length(body) between 1 and 280),
  kind text not null default 'note' check (kind in ('note','looking','offer','event')),
  created_at timestamptz not null default now()
);
create index posts_created_idx on public.posts (created_at desc);
create index posts_author_idx on public.posts (author_id);

create table public.swipes (
  swiper_id uuid not null default auth.uid() references public.profiles(id) on delete cascade,
  target_id uuid not null references public.profiles(id) on delete cascade,
  liked boolean not null,
  created_at timestamptz not null default now(),
  primary key (swiper_id, target_id),
  check (swiper_id <> target_id)
);
create index swipes_target_idx on public.swipes (target_id);

create table public.rooms (
  id bigint generated always as identity primary key,
  code text not null unique default upper(substr(md5(random()::text), 1, 5)),
  host_id uuid not null default auth.uid() references public.profiles(id) on delete cascade,
  topic text not null check (char_length(topic) between 1 and 80),
  spot text not null check (char_length(spot) between 1 and 60),
  time_label text not null check (char_length(time_label) between 1 and 40),
  max_size int not null default 8 check (max_size between 2 and 20),
  women_only boolean not null default false,
  created_at timestamptz not null default now()
);
create index rooms_host_idx on public.rooms (host_id);

create table public.room_members (
  room_id bigint not null references public.rooms(id) on delete cascade,
  user_id uuid not null default auth.uid() references public.profiles(id) on delete cascade,
  joined_at timestamptz not null default now(),
  primary key (room_id, user_id)
);
create index room_members_user_idx on public.room_members (user_id);

-- RLS
alter table public.profiles enable row level security;
alter table public.contacts enable row level security;
alter table public.posts enable row level security;
alter table public.swipes enable row level security;
alter table public.rooms enable row level security;
alter table public.room_members enable row level security;

create policy "profiles readable by all" on public.profiles for select using (true);
create policy "insert own profile" on public.profiles for insert to authenticated with check ((select auth.uid()) = id);
create policy "update own profile" on public.profiles for update to authenticated using ((select auth.uid()) = id) with check ((select auth.uid()) = id);

create policy "own contact" on public.contacts for all to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

create policy "posts readable by all" on public.posts for select using (true);
create policy "insert own post" on public.posts for insert to authenticated with check ((select auth.uid()) = author_id);
create policy "delete own post" on public.posts for delete to authenticated using ((select auth.uid()) = author_id);

create policy "see own swipes" on public.swipes for select to authenticated using ((select auth.uid()) = swiper_id);
create policy "insert own swipe" on public.swipes for insert to authenticated with check ((select auth.uid()) = swiper_id);
create policy "update own swipe" on public.swipes for update to authenticated using ((select auth.uid()) = swiper_id) with check ((select auth.uid()) = swiper_id);

create policy "rooms readable by all" on public.rooms for select using (true);
create policy "host creates room" on public.rooms for insert to authenticated with check ((select auth.uid()) = host_id);
create policy "host deletes room" on public.rooms for delete to authenticated using ((select auth.uid()) = host_id);

create policy "members readable by all" on public.room_members for select using (true);
create policy "join as self" on public.room_members for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "leave as self" on public.room_members for delete to authenticated using ((select auth.uid()) = user_id);

-- matches: mutual likes, with whatsapp revealed only here
create or replace function public.my_matches()
returns table (id uuid, name text, brief text, tags text[], emoji text, whatsapp text)
language sql stable security definer set search_path = ''
as $$
  select p.id, p.name, p.brief, p.tags, p.emoji, c.whatsapp
  from public.swipes a
  join public.swipes b on b.swiper_id = a.target_id and b.target_id = a.swiper_id and b.liked
  join public.profiles p on p.id = a.target_id
  left join public.contacts c on c.user_id = p.id
  where a.swiper_id = auth.uid() and a.liked
$$;
revoke execute on function public.my_matches() from public, anon;
grant execute on function public.my_matches() to authenticated;

-- realtime
alter publication supabase_realtime add table public.posts, public.room_members, public.profiles;
