-- Add watch queue order and illustrated DVD/Criterion spine styling for VOL. 06 Cinema
alter table public.media_entries
  add column if not exists want_order integer,
  add column if not exists spine_style jsonb;

create index if not exists idx_media_entries_want_order
  on public.media_entries (user_id, status, want_order asc nulls last);
