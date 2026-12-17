-- Student, teacher and admin portals. Course ids match js/data.js.
create schema if not exists private;
grant usage on schema private to authenticated;

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null default '' check (char_length(full_name) <= 120),
  email text,
  phone text check (char_length(phone) <= 40),
  role text not null default 'student' check (role in ('student','teacher','admin')),
  requested_role text not null default 'student' check (requested_role in ('student','teacher')),
  created_at timestamptz not null default now()
);

create function private.handle_new_user() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id, full_name, email, phone, requested_role)
  values (new.id, left(coalesce(new.raw_user_meta_data->>'full_name', ''), 120), new.email,
          left(new.raw_user_meta_data->>'phone', 40),
          case when new.raw_user_meta_data->>'requested_role' = 'teacher' then 'teacher' else 'student' end);
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users for each row execute function private.handle_new_user();

create table public.course_teachers (
  course_id text not null check (char_length(course_id) between 1 and 120),
  teacher_id uuid not null references public.profiles(id) on delete cascade,
  primary key (course_id, teacher_id)
);
create table public.enrollments (
  course_id text not null check (char_length(course_id) between 1 and 120),
  student_id uuid not null references public.profiles(id) on delete cascade,
  status text not null default 'active' check (status in ('active','paused','completed')),
  created_at timestamptz not null default now(),
  primary key (course_id, student_id)
);
create index enrollments_student_idx on public.enrollments (student_id);
create index course_teachers_teacher_idx on public.course_teachers (teacher_id);

-- Access helpers (private schema: not callable through the public API).
create function private.my_role() returns text language sql stable security definer set search_path = '' as
  $$ select role from public.profiles where id = (select auth.uid()) $$;
create function private.is_admin() returns boolean language sql stable security definer set search_path = '' as
  $$ select coalesce(private.my_role() = 'admin', false) $$;
create function private.teaches(c text) returns boolean language sql stable security definer set search_path = '' as
  $$ select exists (select 1 from public.course_teachers t join public.profiles p on p.id = t.teacher_id
                    where t.course_id = c and t.teacher_id = (select auth.uid()) and p.role in ('teacher','admin')) $$;
create function private.enrolled(c text) returns boolean language sql stable security definer set search_path = '' as
  $$ select exists (select 1 from public.enrollments where course_id = c and student_id = (select auth.uid()) and status = 'active') $$;
create function private.student_in(c text, s uuid) returns boolean language sql stable security definer set search_path = '' as
  $$ select exists (select 1 from public.enrollments where course_id = c and student_id = s) $$;
create function private.can_view(c text) returns boolean language sql stable security definer set search_path = '' as
  $$ select private.is_admin() or private.teaches(c) or private.enrolled(c) $$;
create function private.can_manage(c text) returns boolean language sql stable security definer set search_path = '' as
  $$ select private.is_admin() or private.teaches(c) $$;
create function private.can_see_profile(target uuid) returns boolean language sql stable security definer set search_path = '' as $$
  select target = (select auth.uid()) or private.is_admin() or exists (
    select 1 from public.enrollments e join public.course_teachers t on t.course_id = e.course_id
    where (t.teacher_id = (select auth.uid()) and e.student_id = target)
       or (e.student_id = (select auth.uid()) and t.teacher_id = target)) $$;
grant execute on all functions in schema private to authenticated;
revoke execute on function private.handle_new_user() from authenticated;

create table public.course_settings (
  course_id text primary key check (char_length(course_id) between 1 and 120),
  meeting_url text check (meeting_url ~ '^https://' and char_length(meeting_url) <= 500),
  schedule_note text check (char_length(schedule_note) <= 500),
  updated_at timestamptz not null default now()
);
create table public.announcements (
  id bigint generated always as identity primary key,
  course_id text not null check (char_length(course_id) between 1 and 120),
  title text not null check (char_length(title) between 1 and 200),
  body text not null default '' check (char_length(body) <= 5000),
  author_id uuid default auth.uid() references public.profiles(id) on delete set null,
  created_at timestamptz not null default now()
);
create table public.resources (
  id bigint generated always as identity primary key,
  course_id text not null check (char_length(course_id) between 1 and 120),
  title text not null check (char_length(title) between 1 and 200),
  kind text not null check (kind in ('lecture','notes','assignment','past_paper','link')),
  url text check (url ~ '^https://' and char_length(url) <= 1000),
  file_path text check (char_length(file_path) <= 500),
  description text check (char_length(description) <= 2000),
  author_id uuid default auth.uid() references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  check (url is not null or file_path is not null)
);
create table public.assessments (
  id bigint generated always as identity primary key,
  course_id text not null check (char_length(course_id) between 1 and 120),
  title text not null check (char_length(title) between 1 and 200),
  held_on date not null default current_date,
  max_marks numeric(6,2) not null check (max_marks > 0),
  created_at timestamptz not null default now()
);
create table public.results (
  assessment_id bigint not null references public.assessments(id) on delete cascade,
  student_id uuid not null references public.profiles(id) on delete cascade,
  marks numeric(6,2) not null check (marks >= 0),
  remarks text check (char_length(remarks) <= 500),
  primary key (assessment_id, student_id)
);
create table public.attendance (
  course_id text not null check (char_length(course_id) between 1 and 120),
  student_id uuid not null references public.profiles(id) on delete cascade,
  held_on date not null,
  present boolean not null,
  primary key (course_id, student_id, held_on)
);
create index announcements_course_idx on public.announcements (course_id, created_at desc);
create index resources_course_idx on public.resources (course_id, created_at desc);
create index assessments_course_idx on public.assessments (course_id);
create index results_student_idx on public.results (student_id);
create index attendance_student_idx on public.attendance (student_id);

create function private.assessment_course(a bigint) returns text language sql stable security definer set search_path = '' as
  $$ select course_id from public.assessments where id = a $$;
grant execute on function private.assessment_course(bigint) to authenticated;

-- Marks may not exceed the assessment's maximum.
create function private.check_marks() returns trigger language plpgsql set search_path = '' as $$
begin
  if new.marks > (select max_marks from public.assessments where id = new.assessment_id) then
    raise exception 'Marks cannot exceed the maximum for this assessment';
  end if;
  return new;
end $$;
create trigger results_check_marks before insert or update on public.results for each row execute function private.check_marks();

-- Row level security
alter table public.profiles enable row level security;
alter table public.course_teachers enable row level security;
alter table public.enrollments enable row level security;
alter table public.course_settings enable row level security;
alter table public.announcements enable row level security;
alter table public.resources enable row level security;
alter table public.assessments enable row level security;
alter table public.results enable row level security;
alter table public.attendance enable row level security;

revoke all on public.profiles, public.course_teachers, public.enrollments, public.course_settings, public.announcements,
  public.resources, public.assessments, public.results, public.attendance from anon, authenticated;

grant select, update (full_name, phone) on public.profiles to authenticated;
create policy "See own and related profiles" on public.profiles for select to authenticated using (private.can_see_profile(id));
create policy "Edit own profile" on public.profiles for update to authenticated using (id = (select auth.uid())) with check (id = (select auth.uid()));

grant select, insert, delete on public.course_teachers to authenticated;
create policy "Signed-in users see teacher assignments" on public.course_teachers for select to authenticated using (true);
create policy "Admins assign teachers" on public.course_teachers for insert to authenticated with check (private.is_admin());
create policy "Admins remove teachers" on public.course_teachers for delete to authenticated using (private.is_admin());

grant select, insert, update (status), delete on public.enrollments to authenticated;
create policy "See own or taught enrollments" on public.enrollments for select to authenticated
  using (student_id = (select auth.uid()) or private.can_manage(course_id));
create policy "Admins enroll" on public.enrollments for insert to authenticated with check (private.is_admin());
create policy "Admins change enrollments" on public.enrollments for update to authenticated using (private.is_admin()) with check (private.is_admin());
create policy "Admins unenroll" on public.enrollments for delete to authenticated using (private.is_admin());

grant select, insert, update (meeting_url, schedule_note, updated_at) on public.course_settings to authenticated;
create policy "View course settings" on public.course_settings for select to authenticated using (private.can_view(course_id));
create policy "Create course settings" on public.course_settings for insert to authenticated with check (private.can_manage(course_id));
create policy "Edit course settings" on public.course_settings for update to authenticated using (private.can_manage(course_id)) with check (private.can_manage(course_id));

grant select, insert (course_id, title, body), delete on public.announcements to authenticated;
create policy "View announcements" on public.announcements for select to authenticated using (private.can_view(course_id));
create policy "Post announcements" on public.announcements for insert to authenticated with check (private.can_manage(course_id));
create policy "Delete announcements" on public.announcements for delete to authenticated using (private.can_manage(course_id));

grant select, insert (course_id, title, kind, url, file_path, description), delete on public.resources to authenticated;
create policy "View resources" on public.resources for select to authenticated using (private.can_view(course_id));
create policy "Add resources" on public.resources for insert to authenticated
  with check (private.can_manage(course_id) and (file_path is null or file_path like course_id || '/%'));
create policy "Delete resources" on public.resources for delete to authenticated using (private.can_manage(course_id));

grant select, insert (course_id, title, held_on, max_marks), delete on public.assessments to authenticated;
create policy "View assessments" on public.assessments for select to authenticated using (private.can_view(course_id));
create policy "Create assessments" on public.assessments for insert to authenticated with check (private.can_manage(course_id));
create policy "Delete assessments" on public.assessments for delete to authenticated using (private.can_manage(course_id));

grant select, insert, update (marks, remarks), delete on public.results to authenticated;
create policy "View own or taught results" on public.results for select to authenticated
  using (student_id = (select auth.uid()) or private.can_manage(private.assessment_course(assessment_id)));
create policy "Enter results" on public.results for insert to authenticated
  with check (private.can_manage(private.assessment_course(assessment_id)) and private.student_in(private.assessment_course(assessment_id), student_id));
create policy "Edit results" on public.results for update to authenticated
  using (private.can_manage(private.assessment_course(assessment_id))) with check (private.can_manage(private.assessment_course(assessment_id)));
create policy "Delete results" on public.results for delete to authenticated using (private.can_manage(private.assessment_course(assessment_id)));

grant select, insert, update (present), delete on public.attendance to authenticated;
create policy "View own or taught attendance" on public.attendance for select to authenticated
  using (student_id = (select auth.uid()) or private.can_manage(course_id));
create policy "Mark attendance" on public.attendance for insert to authenticated
  with check (private.can_manage(course_id) and private.student_in(course_id, student_id));
create policy "Edit attendance" on public.attendance for update to authenticated using (private.can_manage(course_id)) with check (private.can_manage(course_id));
create policy "Delete attendance" on public.attendance for delete to authenticated using (private.can_manage(course_id));

-- Admins read website form submissions and track their status.
grant select, update (status) on public.registrations, public.contact_messages to authenticated;
create policy "Admins read registrations" on public.registrations for select to authenticated using (private.is_admin());
create policy "Admins update registrations" on public.registrations for update to authenticated using (private.is_admin()) with check (private.is_admin());
create policy "Admins read messages" on public.contact_messages for select to authenticated using (private.is_admin());
create policy "Admins update messages" on public.contact_messages for update to authenticated using (private.is_admin()) with check (private.is_admin());

-- Admin-only role change (users can never change their own role).
create function public.set_user_role(target uuid, new_role text) returns void language plpgsql security definer set search_path = '' as $$
begin
  if not private.is_admin() then raise exception 'Only admins can change roles'; end if;
  if new_role not in ('student','teacher','admin') then raise exception 'Invalid role'; end if;
  if target = (select auth.uid()) and new_role <> 'admin' then raise exception 'You cannot remove your own admin access'; end if;
  update public.profiles set role = new_role where id = target;
end $$;
revoke execute on function public.set_user_role(uuid, text) from public, anon;
grant execute on function public.set_user_role(uuid, text) to authenticated;

-- Private storage for lecture files and notes: course-files/<course_id>/<file>
insert into storage.buckets (id, name, public, file_size_limit)
values ('course-files', 'course-files', false, 52428800)
on conflict (id) do nothing;
create policy "View course files" on storage.objects for select to authenticated
  using (bucket_id = 'course-files' and private.can_view((storage.foldername(name))[1]));
create policy "Upload course files" on storage.objects for insert to authenticated
  with check (bucket_id = 'course-files' and private.can_manage((storage.foldername(name))[1]));
create policy "Delete course files" on storage.objects for delete to authenticated
  using (bucket_id = 'course-files' and private.can_manage((storage.foldername(name))[1]));
