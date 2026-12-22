-- Live classes: per-slot email reminders, a log of every notification sent, and a scheduler.

-- Minutes before a class that enrolled students are emailed. NULL turns the reminder off.
alter table public.class_schedule
  add column if not exists remind_minutes smallint default 15
  check (remind_minutes is null or remind_minutes between 5 and 180);

-- One row per notification: automatic reminders (one per slot per day) and class links sent by an admin.
create table if not exists public.notification_log (
  id bigint generated always as identity primary key,
  kind text not null check (kind in ('reminder', 'class_link')),
  slot_id bigint references public.class_schedule(id) on delete cascade,
  class_date date,
  course_ids text[] not null default '{}',
  title text,
  link text,
  recipients int not null default 0,
  status text not null default 'pending' check (status in ('pending', 'sent', 'failed', 'no_recipients', 'not_configured')),
  error text,
  sent_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  unique (slot_id, class_date)
);
create index if not exists notification_log_created_idx on public.notification_log(created_at desc);
alter table public.notification_log enable row level security;
-- Only admins read the log. Rows are written by the Edge Functions with the service role.
create policy "admins read notification log" on public.notification_log
  for select to authenticated using (private.is_admin());
grant select on public.notification_log to authenticated;

-- Every 5 minutes, ask the class-reminders function to email classes that are about to start.
-- The function only sends reminders that are due and logs each one, so extra calls send nothing.
create extension if not exists pg_cron;
select cron.schedule('class-reminders', '*/5 * * * *', $$
  select net.http_post(
    url := 'https://gyhzohizsifqhpfsoimg.supabase.co/functions/v1/class-reminders',
    headers := '{"Content-Type": "application/json"}'::jsonb,
    body := '{}'::jsonb
  )
$$);

-- The course's display name, saved with each slot so reminder emails can name the class.
alter table public.class_schedule add column if not exists course_name text check (course_name is null or char_length(course_name) <= 160);
