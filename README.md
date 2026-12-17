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
  `notify-submission` (email alerts) and `admin-create-user`.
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
4. **Email alerts:** sign up at resend.com and create an API key. In Supabase → Edge Functions → Secrets, add `RESEND_API_KEY` and
   `ALERT_EMAIL` (where alerts go). Until a domain is verified in Resend, it only delivers to the Resend account's own address.
   After verifying the client's domain, also add `ALERT_FROM`, for example `AEH Website <alerts@clientdomain.com>`.
5. **Password-reset emails:** in Supabase → Authentication → Emails → SMTP Settings, use host `smtp.resend.com`, port `465`,
   username `resend`, a Resend API key as the password, and a sender on the verified domain.
6. **First admin:** in Supabase → Authentication → Users → Add user → Create new user, enter an email that is on the
   admin allowlist, set a password, and tick "Auto confirm". That account becomes admin. To allow another admin email, run in the SQL Editor:
   `insert into private.admin_emails values ('client@example.com');`. Otherwise, change a user's role in the admin portal under **Users & Roles**.
