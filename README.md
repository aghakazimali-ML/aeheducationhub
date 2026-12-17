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
`register.html` · `student-login.html` · `teacher-login.html`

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

## Not yet connected
The student and teacher logins are pages only; real portals need Supabase Auth and a dashboard, which can be built on this same project.
