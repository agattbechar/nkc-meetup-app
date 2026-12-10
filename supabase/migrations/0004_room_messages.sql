create table public.room_messages (
  id bigint generated always as identity primary key,
  room_id bigint not null references public.rooms(id) on delete cascade,
  author_id uuid not null default auth.uid() references public.profiles(id) on delete cascade,
  body text not null check (char_length(body) between 1 and 300),
  created_at timestamptz not null default now()
);
create index room_messages_room_idx on public.room_messages (room_id, created_at);
create index room_messages_author_idx on public.room_messages (author_id);
alter table public.room_messages enable row level security;
create policy "members read circle chat" on public.room_messages for select to authenticated
  using (exists (select 1 from public.room_members m where m.room_id = room_messages.room_id and m.user_id = (select auth.uid())));
create policy "members write circle chat" on public.room_messages for insert to authenticated
  with check ((select auth.uid()) = author_id and exists (select 1 from public.room_members m where m.room_id = room_messages.room_id and m.user_id = (select auth.uid())));
alter publication supabase_realtime add table public.room_messages;
