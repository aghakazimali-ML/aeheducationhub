-- Emails that become admin automatically when they sign up (not reachable through the public API).
create table private.admin_emails (email text primary key check (email = lower(email)));
-- The developer's email was inserted here when this was applied. To add an admin email:
-- insert into private.admin_emails (email) values ('someone@example.com');

create or replace function private.handle_new_user() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id, full_name, email, phone, role, requested_role)
  values (new.id, left(coalesce(new.raw_user_meta_data->>'full_name', ''), 120), new.email,
          left(new.raw_user_meta_data->>'phone', 40),
          case when exists (select 1 from private.admin_emails where email = lower(new.email)) then 'admin' else 'student' end,
          case when new.raw_user_meta_data->>'requested_role' = 'teacher' then 'teacher' else 'student' end);
  return new;
end $$;
