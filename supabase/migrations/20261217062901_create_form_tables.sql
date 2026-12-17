-- Applied to the aeh-education-hub Supabase project on 2026-12-17.
create table public.registrations (
  id bigint generated always as identity primary key,
  created_at timestamptz not null default now(),
  student_name text not null check (char_length(student_name) between 1 and 120),
  parent_name text check (char_length(parent_name) <= 120),
  email text not null check (char_length(email) <= 200 and email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
  phone text not null check (char_length(phone) between 5 and 40),
  class_level text not null check (char_length(class_level) between 1 and 120),
  city text check (char_length(city) <= 120),
  course_id text not null check (char_length(course_id) between 1 and 120),
  course_name text check (char_length(course_name) <= 200),
  preferred_time text check (char_length(preferred_time) <= 40),
  source text check (char_length(source) <= 60),
  notes text check (char_length(notes) <= 2000),
  status text not null default 'new' check (status in ('new','contacted','enrolled','declined'))
);

create table public.contact_messages (
  id bigint generated always as identity primary key,
  created_at timestamptz not null default now(),
  name text not null check (char_length(name) between 1 and 120),
  email text not null check (char_length(email) <= 200 and email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
  phone text check (char_length(phone) <= 40),
  subject text check (char_length(subject) <= 120),
  message text not null check (char_length(message) between 1 and 5000),
  status text not null default 'new' check (status in ('new','replied','closed'))
);

alter table public.registrations enable row level security;
alter table public.contact_messages enable row level security;

-- Website visitors may only submit new rows; they cannot read, change or delete anything.
create policy "Anyone can submit a registration" on public.registrations
  for insert to anon, authenticated with check (status = 'new');
create policy "Anyone can send a contact message" on public.contact_messages
  for insert to anon, authenticated with check (status = 'new');

revoke all on public.registrations, public.contact_messages from anon, authenticated;
grant insert (student_name, parent_name, email, phone, class_level, city, course_id, course_name, preferred_time, source, notes)
  on public.registrations to anon, authenticated;
grant insert (name, email, phone, subject, message) on public.contact_messages to anon, authenticated;

create index registrations_created_at_idx on public.registrations (created_at desc);
create index contact_messages_created_at_idx on public.contact_messages (created_at desc);
