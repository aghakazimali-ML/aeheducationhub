# AEH Education Hub

Website and student, teacher and admin portals for AEH Education Hub ("Learn • Grow • Achieve").
Built with Next.js (App Router, TypeScript, Tailwind) and Supabase, hosted on Vercel.

```bash
npm install
npm run dev        # http://localhost:3000
npm run build      # production build (also type-checks)
npm run lint
```

## Editing content
All site content lives in `src/content/`. Edit these files; pages update automatically.

| File | What it holds |
|---|---|
| `site.ts` | Name, contact details, social links, FAQs, and `FEATURES` (paid-package switches) |
| `courses.ts` | Course categories and every course: code, teacher, duration, fee, description, outline |
| `people.ts` | Teachers, directors and testimonials (photos in `public/images/people/`) |
| `workshops.ts` | Upcoming and completed workshops, with dates, trainers, fees and seat limits |

- A course's `id` is stored in enrollments, the timetable and registrations. Don't change the `id` of a course that has students.
- Set a fee with the `fee` field, for example `fee: "PKR 4,000 / month"`. Courses without one show "Fee to be confirmed".
- Add the Facebook page URL to `social.facebook` in `site.ts`. The Facebook button stays hidden while it's empty.

## Pages
Home, Courses (search, plus filters by category, class, subject and teacher), A Levels, O Levels, FSC & Matric, one page per course,
Workshops and one page per workshop, About, Our Directors, Teachers, Testimonials, Contact, FAQs, Terms, Privacy, Register,
Student login and Teacher login. `sitemap.xml`, `robots.txt`, Open Graph images and structured data (JSON-LD) are generated for SEO.

## Portals

| Who | Signs in at | Can do |
|---|---|---|
| Student | `/student-login` | Their courses, weekly timetable with Google Meet "Join" buttons, announcements, profile and password |
| Teacher | `/teacher-login` | Their classes and student lists, timetable (add or remove class times), announcements, default class link |
| Admin | either login page | Approve registrations and create student or teacher accounts, manage roles, enrol students, assign teachers, set timetables, post announcements, read contact messages |

- **Accounts are created by the admin.** There is no public sign-up. In **Registrations**, "Approve & create account" creates the student and enrols them.
  **Create Account** does the same for anyone. The login details are shown once, with Copy and WhatsApp share buttons. This runs through the `admin-create-user` Edge Function.
- Access is enforced in the database with row-level security, so a page can't show data that its user isn't allowed to see.
- **Paid LMS package:** recorded lectures and notes uploads, attendance, and tests and marks are already built. They're switched off in
  `FEATURES` in `src/content/site.ts`. Set a feature to `true` to turn it on; the pages and menu items appear.

## Supabase
- Project **aeh-education-hub**. The URL and publishable key are in `src/lib/supabase/config.ts`, or can be set with the
  `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` environment variables. The publishable key is safe in site code.
  Never put the `service_role` or secret key in the site; only the Edge Functions use it, from their own environment.
- `supabase/migrations/` holds every database change, so the setup can be rebuilt in another project. `supabase/functions/` holds the Edge Functions:
  `notify-submission` (registration and contact alerts), `admin-create-user`, `class-links` (Live Classes page) and
  `class-reminders` (run every 5 minutes by the database's `pg_cron` to email reminders before each class). Their email
  code is shared in `supabase/functions/_shared/mail.ts`.

## Fees and the parent portal

Fee tracking is part of the paid package and is switched off (`FEATURES.fees = false` in `src/content/site.ts`).
Set it to `true` to show the Fees pages to admins, students and parents. The parent portal is on.

- **Fees** (Admin → Fees): set each course's monthly fee, press "Create <month> fees" to add a fee for every active
  enrollment (existing fees are left alone), add one-off fees, then Mark paid (date, method, reference), Waive or Undo.
  Unpaid rows have a WhatsApp reminder button (to the parent's phone if a parent is linked). Download CSV for records.
- **Payment details** shown to students and parents live in `FEE_PAYMENT` in `src/content/site.ts`: add the academy's
  JazzCash / Easypaisa / bank account there. Students and parents get a "Send receipt on WhatsApp" button.
- **Parents** sign in at `/parent-login`. Create them under Create Account (choose "Parent" and the child), or right after
  approving a student. Link more children under Admin → Parents. A parent sees only their linked children's courses,
  timetable, attendance, fees and announcements, and cannot change anything. Database rules enforce this
  (`supabase/migrations/20261223120000_fees_and_parents.sql`).

## Portal extras
- **Admin dashboard** (`/portal/admin`): new registrations, unread messages, active students, today's classes (live now, Join,
  share on WhatsApp), workshop seats left, latest registrations and quick actions. Users & Roles moved to `/portal/admin/users`.
- **One-click attendance:** when a student presses Join during class time (from 15 minutes before it starts until it ends,
  Pakistan time), they are marked present with the time they joined (`record_class_join` in the database). Teachers (Attendance)
  and admins (Attendance) see who joined, can correct and save the rest, and see each student's rate. Students see theirs
  under My Attendance. Switched on with `FEATURES.attendance` in `src/content/site.ts`.
- **WhatsApp:** every phone number in the portals has a WhatsApp chat button, and class links can be shared to WhatsApp from
  the dashboard and Live Classes.
- **Calendar:** each class has an Add to Google Calendar button (repeats weekly), and students can download all classes as one
  calendar file (Apple, Outlook, Google) with a reminder 15 minutes before.
- **Dark mode and app install:** the portal has a Dark/Light switch (it follows the phone's setting until chosen; the public
  website always keeps its own design). The portal can be installed like an app: an Install app button on Android and desktop
  Chrome or Edge, or Share → Add to Home Screen on iPhone. Icons are in `public/icons/`, settings in `src/app/manifest.ts`.

## Live classes and reminders
- **Admin → Live Classes:** tick the classes, paste a Google Meet or Zoom link, and send it. It is posted as an announcement in
  those classes and emailed to every active student enrolled in them. Tick "save as the regular class link" to keep it on the course.
- **Reminders:** each class in the timetable has an email reminder setting (Off, or 5 to 60 minutes before; 15 by default).
  Students and the class's teachers get an email with the Join button before the class. Times are Pakistan time.
- Students see a "Next class / Live now" card with a Join Google Meet or Join Zoom button on My Courses and My Timetable.
- Track form submissions in the admin portal, or in Supabase → Table Editor (`registrations`, `contact_messages`).
- **Free plan:** Supabase pauses free projects after about a week with no activity.
- **Handover:** the client creates a Supabase organization and invites you. Then go to Project Settings → General → Transfer project. URLs and keys don't change.

## Going live (checklist)
1. **Deploy:** on vercel.com, choose Add New → Project and import this GitHub repository. Framework: Next.js; no other settings are needed.
   Add the environment variable `NEXT_PUBLIC_SITE_URL` with the live address (for example `https://aeheducationhub.com`), then deploy.
   To use your own domain, go to the Vercel project → Settings → Domains.
2. **Auth URLs:** in Supabase → Authentication → URL Configuration, set **Site URL** to the live address and add
   `https://<your-domain>/auth/callback` under Redirect URLs.
3. **Turn off public sign-ups:** in Supabase → Authentication → Sign In / Providers, turn off "Allow new users to sign up".
   Admins create every account, so nobody else needs to sign up.
4. **Email (alerts, class links, reminders):** everything is sent from and to the academy's Gmail,
   `aeh.educationofficial@gmail.com`. Sign in to that Google account → Manage account → Security → turn on 2-Step Verification →
   search "App passwords" → create one named "AEH website" and copy the 16-letter password. In Supabase → Edge Functions →
   Secrets, add `GMAIL_APP_PASSWORD` with that value. Then press **Send test email** on Admin → Live Classes.
   Optional secrets: `ALERT_EMAIL` (send registration alerts somewhere else; several addresses separated by commas) and
   `GMAIL_USER` (send from a different Gmail). Resend still works as a fallback with `RESEND_API_KEY`.
5. **Password-reset emails:** in Supabase → Authentication → Emails → SMTP Settings, use host `smtp.gmail.com`, port `465`,
   username `aeh.educationofficial@gmail.com`, the same app password, and that address as the sender.
6. **First admin:** in Supabase → Authentication → Users → Add user → Create new user, enter an email that is on the
   admin allowlist, set a password, and tick "Auto confirm". That account becomes admin. To allow another admin email, run in the SQL Editor:
   `insert into private.admin_emails values ('client@example.com');`. Otherwise, change a user's role in the admin portal under **Users & Roles**.
