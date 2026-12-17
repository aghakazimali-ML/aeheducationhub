-- Seats taken per workshop, readable by anyone (counts only, no personal data).
create or replace function public.workshop_seats_taken(ids text[])
returns table(id text, taken int)
language sql stable security definer set search_path = ''
as $$
  select r.course_id, count(*)::int from public.registrations r
  where r.course_id = any(ids) and coalesce(r.status, 'new') <> 'declined'
  group by r.course_id
$$;
revoke all on function public.workshop_seats_taken(text[]) from public;
grant execute on function public.workshop_seats_taken(text[]) to anon, authenticated;

-- Weekly class timetable: one row per recurring class slot.
create table if not exists public.class_schedule (
  id bigint generated always as identity primary key,
  course_id text not null,
  weekday smallint not null check (weekday between 0 and 6), -- 0 = Sunday
  start_time time not null,
  end_time time not null,
  meet_url text check (meet_url is null or meet_url ~* '^https://'),
  note text check (note is null or char_length(note) <= 200),
  created_by uuid default auth.uid() references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  check (end_time > start_time)
);
create index if not exists class_schedule_course_idx on public.class_schedule(course_id);
alter table public.class_schedule enable row level security;

create policy "schedule readable by course members" on public.class_schedule
  for select to authenticated using (private.can_view(course_id));
create policy "schedule managed by course staff" on public.class_schedule
  for insert to authenticated with check (private.can_manage(course_id));
create policy "schedule updated by course staff" on public.class_schedule
  for update to authenticated using (private.can_manage(course_id)) with check (private.can_manage(course_id));
create policy "schedule deleted by course staff" on public.class_schedule
  for delete to authenticated using (private.can_manage(course_id));

grant select, insert, update, delete on public.class_schedule to authenticated;
