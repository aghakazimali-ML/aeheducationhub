-- Announcements can be emailed to the class (students, their parents, and for admins the teachers).
-- emailed_at stops the same announcement being emailed twice.
alter table public.announcements add column emailed_at timestamptz;
alter table public.notification_log drop constraint if exists notification_log_kind_check;
alter table public.notification_log add constraint notification_log_kind_check check (kind in ('reminder','class_link','announcement'));
