-- Indexes suggested by the Supabase performance advisor.
create index announcements_author_idx on public.announcements (author_id);
create index resources_author_idx on public.resources (author_id);
