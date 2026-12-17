-- Email alerts: after each new submission, ask the notify-submission Edge Function to send pending alerts.
create extension if not exists pg_net with schema extensions;

alter table public.registrations    add column notified_at timestamptz;
alter table public.contact_messages add column notified_at timestamptz;

create index registrations_pending_idx    on public.registrations (id) where notified_at is null;
create index contact_messages_pending_idx on public.contact_messages (id) where notified_at is null;

-- The function ignores the request body and only emails real rows that have not been emailed yet,
-- so calling its URL directly can never send a fake or duplicate alert.
create or replace function public.request_submission_alert()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform net.http_post(
    url := 'https://gyhzohizsifqhpfsoimg.supabase.co/functions/v1/notify-submission',
    headers := '{"Content-Type": "application/json"}'::jsonb,
    body := jsonb_build_object('table', tg_table_name)
  );
  return null;
end;
$$;

revoke all on function public.request_submission_alert() from public, anon, authenticated;

create trigger registrations_email_alert after insert on public.registrations
  for each row execute function public.request_submission_alert();
create trigger contact_messages_email_alert after insert on public.contact_messages
  for each row execute function public.request_submission_alert();
