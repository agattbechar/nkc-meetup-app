-- Opt-in public links on profiles (empty unless the user fills them in).
alter table public.profiles
  add column github text check (github ~ '^[A-Za-z0-9-]{1,39}$'),
  add column public_email text check (public_email ~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' and char_length(public_email) <= 120);
