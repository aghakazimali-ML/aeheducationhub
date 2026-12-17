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

## Not yet connected
The student and teacher logins are pages only; real portals need Supabase Auth and a dashboard, which can be built on this same project.
