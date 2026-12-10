create or replace function public.enforce_room_capacity()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if (select count(*) from public.room_members where room_id = new.room_id)
     >= (select max_size from public.rooms where id = new.room_id) then
    raise exception 'room_full';
  end if;
  return new;
end $$;
revoke execute on function public.enforce_room_capacity() from public, anon, authenticated;
create trigger room_capacity before insert on public.room_members
for each row execute function public.enforce_room_capacity();
