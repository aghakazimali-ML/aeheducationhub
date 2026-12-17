# AEH Education Hub website

Static site (HTML, CSS, JavaScript): no build step. Open `index.html`, or serve the folder:

```bash
python3 -m http.server 8000
```

## Editing content
All courses, teachers, directors, workshops, testimonials and contact details are in `js/data.js`.
Entries marked `PLACEHOLDER` are sample content and should be replaced with real details.

## Pages
`index.html` home · `courses.html` all courses with search/filters/sort · `a-levels.html` · `o-levels.html` ·
`fsc-matric.html` · `course.html?id=…` page for each course · `workshops.html` · `about.html` · `contact.html` ·
`register.html` · `student-login.html` · `teacher-login.html` · `student-portal.html` · `teacher-portal.html` · `admin.html` · `reset-password.html`

## Form submissions (Supabase)
The registration and contact forms save to the Supabase project **aeh-education-hub**
(tables `registrations` and `contact_messages`). The project URL and publishable key are in `js/data.js` under `SITE.supabase`.

- **View submissions:** Supabase dashboard → aeh-education-hub → Table Editor. Use the `status` column to track
  follow-up (`new`, `contacted`, `enrolled`, `declined` for registrations; `new`, `replied`, `closed` for messages).
- **Security:** visitors can only add rows. They cannot read, edit or delete submissions, and they cannot set `status`.
  The publishable key is safe to keep in the website code. Never put the `service_role` / secret key in the site.
- **Database setup:** `supabase/migrations/` holds the SQL that created the tables, so the setup can be rebuilt in another project.
- **Handing over to the client:** in Supabase, the client creates their own organization and invites you. Then go to
  Project Settings → General → Transfer project and choose their organization. The URL and keys stay the same, so the site keeps working.
- **Free plan:** Supabase pauses free projects after about a week with no activity. Keep the site in use, or upgrade the client to a paid plan once it goes live.

## Email alerts (one-time setup)
Every new registration and contact message is emailed to the client. The `notify-submission` Edge Function
(`supabase/functions/`) does this through [Resend](https://resend.com), and a database trigger runs it after each submission.
It's deployed, but it stays switched off until you add two secrets:

1. Sign up at resend.com (free: 3,000 emails/month) and create an API key.
2. In Supabase → aeh-education-hub → **Edge Functions → Secrets**, add:
   - `RESEND_API_KEY`: the Resend key
   - `ALERT_EMAIL`: where alerts go (several addresses can be separated by commas)
3. Submit a test registration on the site. The email should arrive within a minute. Replying to it answers the student directly.

**Sending to the client's address:** until a domain is verified in Resend, Resend only delivers to the email address of the
Resend account itself. So either sign up to Resend with the client's email, or verify the client's domain in Resend
(Domains → Add domain) and then add a third secret, `ALERT_FROM`, e.g. `AEH Website <alerts@clientdomain.com>`.

Nothing is lost while alerts are off: submissions made before the secrets are added are emailed (up to 20 at a time)
the next time someone submits a form. If an email fails it's retried the same way. The `notified_at` column shows when each was emailed.

## Student, teacher and admin portals
Logins use Supabase Auth on the same project.

| Who | Signs in at | Can do |
|---|---|---|
| Student | `student-login.html`, then `student-portal.html` | See their courses, live class link and schedule, announcements, recorded lectures and notes, marks and attendance; edit profile; change password |
| Teacher | `teacher-login.html`, then `teacher-portal.html` | For courses they're assigned to: see enrolled students, post announcements, upload files (up to 50 MB) or add links, take attendance, create tests and enter marks, set the class link and schedule |
| Admin | either login page, then `admin.html` | Approve teacher requests, change roles, enroll students, assign teachers to courses, see and track website registrations and contact messages |

How accounts work:
- Students create their own account. They see nothing until an admin enrolls them in a course. The Registrations tab has an **Enroll** button once the student has an account with the same email.
- Teachers *request* an account on the teacher login page. They can't sign in until an admin approves them under **Users & Approvals**.
- Nobody can change their own role. Access is enforced in the database (row-level security), not only in the page.
  Files are private: students get a temporary link only for courses they're enrolled in.

### Setup before going live (required)
1. **Email for sign-ups and password resets.** Supabase's built-in email only sends to members of your Supabase team,
   so student sign-ups fail until you add your own email sending. In Resend, verify the client's domain
   (Domains → Add domain). Then in Supabase → **Authentication → Emails → SMTP Settings**, turn on custom SMTP:
   host `smtp.resend.com`, port `465`, username `resend`, password = a Resend API key, and a sender address on the verified domain.
2. **Website address.** In Supabase → **Authentication → URL Configuration**, set **Site URL** to the live site
   (e.g. `https://aeheducationhub.com`). Under Redirect URLs add `https://aeheducationhub.com/student-login.html`,
   `https://aeheducationhub.com/teacher-login.html` and `https://aeheducationhub.com/reset-password.html`.
   Without this, the links in confirmation and reset emails point to the wrong place.
3. **Admins.** The developer's email is pre-approved, so that account becomes admin automatically when it signs up.
   To make the client admin: once they've created an account, change their role to `admin` under **Users & Approvals**
   in the admin panel. To pre-approve another email before sign-up, run in Supabase → SQL Editor:
   `insert into private.admin_emails values ('client@example.com');`
   At handover, remove the developer's access: change your own role in the panel (from the client's admin account) and run
   `delete from private.admin_emails where email = 'your@email.com';`

Courses come from `js/data.js`. Enrollments and teacher assignments store the course `id`, so don't change
a course's name in a way that changes its id once students are enrolled in it.

