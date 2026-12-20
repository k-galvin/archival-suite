-- Add reading stack order and edition-matched spine styling for VOL. 05 Books
alter table public.book_entries
  add column if not exists want_order integer,
  add column if not exists spine_style jsonb;

create index if not exists idx_book_entries_want_order
  on public.book_entries (user_id, status, want_order asc nulls last);
