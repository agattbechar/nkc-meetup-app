-- Events: big meetups reuse rooms (live attendees, QR, chat) with a kind flag and large capacity.
alter table public.rooms add column kind text not null default 'circle' check (kind in ('circle', 'event'));
alter table public.rooms drop constraint rooms_max_size_check;
alter table public.rooms add constraint rooms_max_size_check
  check ((kind = 'circle' and max_size between 2 and 20) or (kind = 'event' and max_size between 2 and 1000));
create index rooms_kind_idx on public.rooms (kind, created_at desc);
