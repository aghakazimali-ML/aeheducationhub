-- Allow "insert or update" saves from the teacher portal (attendance, marks, class settings),
-- while still requiring that the student is enrolled in the course.
grant update (course_id, student_id, held_on, present) on public.attendance to authenticated;
drop policy "Edit attendance" on public.attendance;
create policy "Edit attendance" on public.attendance for update to authenticated
  using (private.can_manage(course_id)) with check (private.can_manage(course_id) and private.student_in(course_id, student_id));

grant update (assessment_id, student_id, marks, remarks) on public.results to authenticated;
drop policy "Edit results" on public.results;
create policy "Edit results" on public.results for update to authenticated
  using (private.can_manage(private.assessment_course(assessment_id)))
  with check (private.can_manage(private.assessment_course(assessment_id)) and private.student_in(private.assessment_course(assessment_id), student_id));

grant update (course_id) on public.course_settings to authenticated;
