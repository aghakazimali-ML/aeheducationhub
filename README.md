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

## Not yet connected
The registration, contact and login forms work only in the browser and send nothing yet. Connect them to a backend or a form service
(e.g. Formspree, Google Forms, Supabase) to receive submissions and run real student and teacher portals.
