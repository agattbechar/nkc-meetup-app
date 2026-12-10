-- Per-user write rate limits in Postgres: anonymous guests can't flood the feed, chat or circles.
create or replace function public.rate_limit()
returns trigger language plpgsql set search_path = '' as $$
declare
  col text := tg_argv[0];
  lim int := tg_argv[1]::int;
  n int;
begin
  execute format('select count(*) from %I.%I where %I = $1 and created_at > now() - interval ''1 minute''',
                 tg_table_schema, tg_table_name, col)
    into n using (to_jsonb(new) ->> col)::uuid;
  if n >= lim then
    raise exception 'slow_down' using hint = 'Too many writes, wait a minute';
  end if;
  return new;
end $$;

create trigger posts_rate_limit before insert on public.posts
  for each row execute function public.rate_limit('author_id', '5');
create trigger room_messages_rate_limit before insert on public.room_messages
  for each row execute function public.rate_limit('author_id', '20');
create trigger rooms_rate_limit before insert on public.rooms
  for each row execute function public.rate_limit('host_id', '3');
