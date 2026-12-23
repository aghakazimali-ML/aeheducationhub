-- One-click attendance: when a student presses Join during class time, they are marked present for that day.
alter table public.attendance add column if not exists joined_at timestamptz;

-- Records a join for the signed-in student. Counts only on the class's day, from 15 minutes before it starts
-- until it ends (Pakistan time), and only for an active enrollment. A teacher's earlier mark is kept.
create or replace function public.record_class_join(slot bigint)
returns boolean language plpgsql security definer set search_path = '' as $$
declare
  s public.class_schedule;
  pk timestamp := now() at time zone 'Asia/Karachi';
  t time := pk::time;
begin
  select * into s from public.class_schedule where id = slot;
  if s.id is null or (select auth.uid()) is null then return false; end if;
  if extract(dow from pk)::int <> s.weekday then return false; end if;
  if t < s.start_time - interval '15 minutes' or t >= s.end_time then return false; end if;
  if not private.enrolled(s.course_id) then return false; end if;
  insert into public.attendance (course_id, student_id, held_on, present, joined_at)
    values (s.course_id, (select auth.uid()), pk::date, true, now())
    on conflict (course_id, student_id, held_on) do update
      set joined_at = coalesce(public.attendance.joined_at, excluded.joined_at);
  return true;
end $$;
revoke all on function public.record_class_join(bigint) from public, anon;
grant execute on function public.record_class_join(bigint) to authenticated;

