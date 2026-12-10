-- Opt-in: copy of the WhatsApp number shown publicly on the profile. Default stays match-gated (contacts table).
alter table public.profiles add column public_whatsapp text check (public_whatsapp ~ '^\+?[0-9]{6,15}$');
