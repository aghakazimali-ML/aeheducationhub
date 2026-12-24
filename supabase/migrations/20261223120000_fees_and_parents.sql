-- Fee tracking and the parent portal.

-- 1. Parent accounts ------------------------------------------------------------------------------------
alter table public.profiles drop constraint if exists profiles_role_check;
alter table public.profiles add constraint profiles_role_check check (role in ('student','teacher','admin','parent'));

create or replace function public.set_user_role(target uuid, new_role text) returns void language plpgsql security definer set search_path = '' as $$
begin
  if not private.is_admin() then raise exception 'Only admins can change roles'; end if;
  if new_role not in ('student','teacher','admin','parent') then raise exception 'Invalid role'; end if;
  if target = (select auth.uid()) and new_role <> 'admin' then raise exception 'You cannot remove your own admin access'; end if;
  update public.profiles set role = new_role where id = target;
end $$;

-- Which students each parent can follow. Only admins create or remove links.
create table public.parent_links (
  parent_id uuid not null references public.profiles(id) on delete cascade,
  student_id uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (parent_id, student_id),
  check (parent_id <> student_id)
);
create index parent_links_student_idx on public.parent_links (student_id);
alter table public.parent_links enable row level security;
revoke all on public.parent_links from anon, authenticated;
grant select, insert, delete on public.parent_links to authenticated;
create policy "See own parent links" on public.parent_links for select to authenticated
  using (parent_id = (select auth.uid()) or student_id = (select auth.uid()) or private.is_admin());
create policy "Admins link parents" on public.parent_links for insert to authenticated with check (private.is_admin());
create policy "Admins unlink parents" on public.parent_links for delete to authenticated using (private.is_admin());

create function private.parent_of(s uuid) returns boolean language sql stable security definer set search_path = '' as
  $$ select exists (select 1 from public.parent_links where parent_id = (select auth.uid()) and student_id = s) $$;
-- The signed-in parent has a child actively enrolled in course c.
create function private.parent_in(c text) returns boolean language sql stable security definer set search_path = '' as
  $$ select exists (select 1 from public.parent_links pl join public.enrollments e on e.student_id = pl.student_id
                    where pl.parent_id = (select auth.uid()) and e.course_id = c and e.status = 'active') $$;
grant execute on function private.parent_of(uuid), private.parent_in(text) to authenticated;

-- Parents see their child's courses (timetable, class links, announcements) but cannot change anything.
create or replace function private.can_view(c text) returns boolean language sql stable security definer set search_path = '' as
  $$ select private.is_admin() or private.teaches(c) or private.enrolled(c) or private.parent_in(c) $$;

-- Parents see their children and their children's teachers; students see their parents.
create or replace function private.can_see_profile(target uuid) returns boolean language sql stable security definer set search_path = '' as $$
  select target = (select auth.uid()) or private.is_admin() or exists (
    select 1 from public.enrollments e join public.course_teachers t on t.course_id = e.course_id
    where (t.teacher_id = (select auth.uid()) and e.student_id = target)
       or (e.student_id = (select auth.uid()) and t.teacher_id = target)
  ) or private.parent_of(target) or exists (
    select 1 from public.parent_links pl where pl.student_id = (select auth.uid()) and pl.parent_id = target
  ) or exists (
    select 1 from public.parent_links pl join public.enrollments e on e.student_id = pl.student_id
      join public.course_teachers t on t.course_id = e.course_id
    where pl.parent_id = (select auth.uid()) and t.teacher_id = target
  ) $$;

drop policy "See own or taught enrollments" on public.enrollments;
create policy "See own, children's or taught enrollments" on public.enrollments for select to authenticated
  using (student_id = (select auth.uid()) or private.parent_of(student_id) or private.can_manage(course_id));

drop policy "View own or taught attendance" on public.attendance;
create policy "View own, children's or taught attendance" on public.attendance for select to authenticated
  using (student_id = (select auth.uid()) or private.parent_of(student_id) or private.can_manage(course_id));

-- 2. Fees -----------------------------------------------------------------------------------------------
-- The monthly fee for each course, in rupees. Only admins see or change it.
create table public.course_fees (
  course_id text primary key check (char_length(course_id) between 1 and 120),
  monthly_fee integer not null check (monthly_fee between 0 and 10000000),
  updated_at timestamptz not null default now()
);
alter table public.course_fees enable row level security;
revoke all on public.course_fees from anon, authenticated;
grant select, insert, update, delete on public.course_fees to authenticated;
create policy "Admins manage course fees" on public.course_fees for all to authenticated using (private.is_admin()) with check (private.is_admin());

-- One fee per student, course and month.
create table public.fees (
  id bigint generated always as identity primary key,
  student_id uuid not null references public.profiles(id) on delete cascade,
  course_id text not null check (char_length(course_id) between 1 and 120),
  month date not null check (extract(day from month) = 1),
  amount integer not null check (amount between 0 and 10000000),
  status text not null default 'due' check (status in ('due','paid','waived')),
  paid_on date,
  method text check (method in ('cash','jazzcash','easypaisa','bank','other')),
  reference text check (char_length(reference) <= 120),
  note text check (char_length(note) <= 300),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (student_id, course_id, month)
);
create index fees_month_idx on public.fees (month, status);
create index fees_student_idx on public.fees (student_id);
alter table public.fees enable row level security;
revoke all on public.fees from anon, authenticated;
grant select, insert, update, delete on public.fees to authenticated;
create policy "See own, children's or all fees" on public.fees for select to authenticated
  using (student_id = (select auth.uid()) or private.parent_of(student_id) or private.is_admin());
create policy "Admins add fees" on public.fees for insert to authenticated with check (private.is_admin());
create policy "Admins update fees" on public.fees for update to authenticated using (private.is_admin()) with check (private.is_admin());
create policy "Admins delete fees" on public.fees for delete to authenticated using (private.is_admin());

-- Creates the month's fee for every active enrollment whose course has a fee set. Existing fees are left alone.
create function public.generate_monthly_fees(m date) returns integer language plpgsql security definer set search_path = '' as $$
declare n integer;
begin
  if not private.is_admin() then raise exception 'Only admins can create fees'; end if;
  insert into public.fees (student_id, course_id, month, amount)
    select e.student_id, e.course_id, date_trunc('month', m)::date, cf.monthly_fee
    from public.enrollments e join public.course_fees cf on cf.course_id = e.course_id
    where e.status = 'active' and cf.monthly_fee > 0
    on conflict (student_id, course_id, month) do nothing;
  get diagnostics n = row_count;
  return n;
end $$;
revoke execute on function public.generate_monthly_fees(date) from public, anon;
grant execute on function public.generate_monthly_fees(date) to authenticated;
