create table if not exists public.follows (
  follower_id uuid not null default auth.uid() references public.profiles(id) on delete cascade,
  followee_id uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (follower_id, followee_id),
  check (follower_id <> followee_id)
);
create index if not exists follows_followee_idx on public.follows (followee_id);
alter table public.follows enable row level security;
create policy "follows readable by all" on public.follows for select using (true);
create policy "follow as self" on public.follows for insert to authenticated with check ((select auth.uid()) = follower_id);
create policy "unfollow as self" on public.follows for delete to authenticated using ((select auth.uid()) = follower_id);
alter publication supabase_realtime add table public.follows;
