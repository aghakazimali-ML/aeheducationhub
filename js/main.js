/* Shared layout, renderers and page logic for AEH Education Hub. Depends on data.js. */
(function () {
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const $ = (sel, root = document) => root.querySelector(sel);
  const params = new URLSearchParams(location.search);
  const teacherById = (id) => TEACHERS.find((t) => t.id === id) || { name: "To be announced" };
  const catById = (id) => CATEGORIES.find((c) => c.id === id);
  const initials = (name) => name.replace(/^(Mr|Ms|Mrs|Dr|Sir|Miss)\.?\s+/i, "").split(/\s+/).map((w) => w[0]).slice(0, 2).join("");
  const page = document.body.dataset.page || "";

  const ICONS = {
    facebook: '<path d="M13.5 22v-8h2.7l.4-3.2h-3.1V8.8c0-.9.3-1.5 1.6-1.5h1.7V4.4c-.3 0-1.3-.1-2.4-.1-2.4 0-4 1.5-4 4.1v2.4H7.7V14h2.7v8z"/>',
    instagram: '<path d="M12 7a5 5 0 1 0 0 10 5 5 0 0 0 0-10zm0 8.2a3.2 3.2 0 1 1 0-6.4 3.2 3.2 0 0 1 0 6.4zM17.3 5.5a1.2 1.2 0 1 0 0 2.4 1.2 1.2 0 0 0 0-2.4zM21.9 7.9c-.1-1.6-.4-3-1.6-4.2S17.7 2.2 16.1 2.1C14.5 2 9.5 2 7.9 2.1 6.3 2.2 4.9 2.5 3.7 3.7S2.2 6.3 2.1 7.9C2 9.5 2 14.5 2.1 16.1c.1 1.6.4 3 1.6 4.2s2.6 1.5 4.2 1.6c1.6.1 6.6.1 8.2 0 1.6-.1 3-.4 4.2-1.6s1.5-2.6 1.6-4.2c.1-1.6.1-6.6 0-8.2zM19.8 18a3.3 3.3 0 0 1-1.8 1.8c-1.3.5-4.3.4-6 .4s-4.7.1-6-.4A3.3 3.3 0 0 1 4.2 18c-.5-1.3-.4-4.3-.4-6s-.1-4.7.4-6A3.3 3.3 0 0 1 6 4.2c1.3-.5 4.3-.4 6-.4s4.7-.1 6 .4A3.3 3.3 0 0 1 19.8 6c.5 1.3.4 4.3.4 6s.1 4.7-.4 6z"/>',
    youtube: '<path d="M23 7.2a3 3 0 0 0-2.1-2.1C19 4.6 12 4.6 12 4.6s-7 0-8.9.5A3 3 0 0 0 1 7.2 31 31 0 0 0 .5 12a31 31 0 0 0 .5 4.8 3 3 0 0 0 2.1 2.1c1.9.5 8.9.5 8.9.5s7 0 8.9-.5a3 3 0 0 0 2.1-2.1 31 31 0 0 0 .5-4.8 31 31 0 0 0-.5-4.8zM9.7 15V9l5.8 3z"/>',
    linkedin: '<path d="M4.98 3.5a2.5 2.5 0 1 1 0 5 2.5 2.5 0 0 1 0-5zM3 9.75h4V21H3zM9.5 9.75h3.8v1.6h.1c.5-1 1.8-2 3.8-2 4 0 4.8 2.6 4.8 6V21h-4v-5c0-1.2 0-2.8-1.7-2.8s-2 1.3-2 2.7V21h-4z"/>',
    whatsapp: '<path d="M17.5 14.4c-.3-.1-1.8-.9-2-1-.3-.1-.5-.1-.7.1l-.9 1.2c-.2.2-.3.2-.6.1-1.6-.8-2.7-1.4-3.8-3.3-.3-.5.3-.5.8-1.6.1-.2 0-.4 0-.5l-.9-2.2c-.2-.6-.5-.5-.7-.5h-.6c-.2 0-.5.1-.8.4-.3.3-1 1-1 2.5s1.1 2.9 1.2 3.1c.1.2 2.1 3.2 5.1 4.5 1.9.8 2.7.9 3.6.7.6-.1 1.8-.7 2-1.5.3-.7.3-1.3.2-1.5-.1-.1-.3-.2-.6-.3zM12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2zm0 18.2c-1.5 0-3-.4-4.2-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2z"/>'
  };
  const socialLinks = () => Object.entries(SITE.social).map(([k, url]) =>
    `<a href="${esc(url)}" target="_blank" rel="noopener" aria-label="${k}"><svg viewBox="0 0 24 24">${ICONS[k] || ""}</svg></a>`).join("");

  /* ---------- Header & footer ---------- */
  const NAV = [
    ["Home", "index.html", "home"],
    ["Courses", "courses.html", "courses", [
      ["All Courses", "courses.html"], ["A Levels", "a-levels.html"], ["O Levels & IGCSE", "o-levels.html"],
      ["FSc & Matric", "fsc-matric.html"], ["University Preparation", "courses.html?category=university"],
      ["Junior Classes", "courses.html?category=junior"], ["Skills Development", "courses.html?category=skills"]]],
    ["Workshops", "workshops.html", "workshops"],
    ["About", "about.html", "about"],
    ["Contact", "contact.html", "contact"]
  ];

  function renderHeader() {
    const el = $("#site-header");
    if (!el) return;
    const links = NAV.map(([label, href, key, sub]) => {
      const active = page === key || (key === "courses" && ["course", "category"].includes(page)) ? " active" : "";
      const drop = sub ? `<ul class="dropdown">${sub.map(([l, h]) => `<li><a href="${h}">${l}</a></li>`).join("")}</ul>` : "";
      return `<li class="${sub ? "has-dropdown" : ""}"><a class="${active}" href="${href}">${label}${sub ? " ▾" : ""}</a>${drop}</li>`;
    }).join("");
    el.outerHTML = `
      <div class="topbar"><div class="container">
        <span>✉ <a href="mailto:${esc(SITE.email)}">${esc(SITE.email)}</a> <span class="hide-sm">&nbsp;·&nbsp; ☎ <a href="tel:${esc(SITE.phone.replace(/\s/g, ""))}">${esc(SITE.phone)}</a></span></span>
        <span><a href="student-login.html">Student Login</a> &nbsp;|&nbsp; <a href="teacher-login.html">Teacher Login</a></span>
      </div></div>
      <header class="site-header"><div class="container nav">
        <a class="brand" href="index.html"><img src="assets/logo.jpg" alt="AEH Education Hub logo"><span>AEH<small>EDUCATION HUB</small></span></a>
        <button class="menu-toggle" aria-label="Open menu" aria-expanded="false">☰</button>
        <ul class="nav-links">${links}</ul>
        <div class="nav-cta"><a class="btn btn-primary btn-sm" href="register.html">Register Now</a></div>
      </div></header>`;
    const toggle = $(".menu-toggle"), menu = $(".nav-links");
    toggle.addEventListener("click", () => {
      const open = menu.classList.toggle("open");
      toggle.setAttribute("aria-expanded", open);
      toggle.textContent = open ? "✕" : "☰";
    });
  }

  function renderFooter() {
    const el = $("#site-footer");
    if (!el) return;
    el.outerHTML = `
      <footer class="site-footer"><div class="container">
        <div class="footer-grid">
          <div class="footer-brand">
            <img src="assets/logo.jpg" alt="AEH logo">
            <p class="tag">${esc(SITE.tagline)}</p>
            <p>An online learning platform making quality education accessible, engaging and meaningful for every learner.</p>
            <div class="socials">${socialLinks()}</div>
          </div>
          <div><h4>Courses</h4><ul>
            ${CATEGORIES.map((c) => `<li><a href="${c.page}">${esc(c.name)}</a></li>`).join("")}
          </ul></div>
          <div><h4>Quick Links</h4><ul>
            <li><a href="about.html">About AEH</a></li><li><a href="workshops.html">Workshops</a></li>
            <li><a href="register.html">Register Now</a></li><li><a href="student-login.html">Student Portal</a></li>
            <li><a href="teacher-login.html">Teacher Portal</a></li><li><a href="contact.html">Contact Us</a></li>
          </ul></div>
          <div><h4>Get in Touch</h4><ul>
            <li>✉ <a href="mailto:${esc(SITE.email)}">${esc(SITE.email)}</a></li>
            <li>☎ <a href="tel:${esc(SITE.phone.replace(/\s/g, ""))}">${esc(SITE.phone)}</a></li>
            <li>📍 ${esc(SITE.address)}</li><li>🕘 ${esc(SITE.hours)}</li>
          </ul></div>
        </div>
        <div class="footer-bottom">© ${new Date().getFullYear()} AEH Education Hub. All rights reserved. · ${esc(SITE.tagline)}</div>
      </div></footer>`;
  }

  /* ---------- Card renderers ---------- */
  const courseCard = (c) => `
    <article class="card course-card fade-in">
      <span class="badge">${esc(catById(c.category).name)}</span>
      ${c.code ? `<span class="code">SYLLABUS CODE ${esc(c.code)}</span>` : ""}
      <h3>${esc(c.name)}</h3>
      <ul class="meta">
        <li><b>Class:</b> ${esc(c.classLevel)}</li>
        <li><b>Teacher:</b> ${esc(teacherById(c.teacher).name)}</li>
        <li><b>Schedule:</b> ${esc(c.schedule)}</li>
        <li><b>Fee:</b> ${esc(c.fee)}</li>
      </ul>
      <div class="card-actions">
        <a class="btn btn-outline btn-sm" href="course.html?id=${encodeURIComponent(c.id)}">View Details</a>
        <a class="btn btn-primary btn-sm" href="register.html?course=${encodeURIComponent(c.id)}">Register</a>
      </div>
    </article>`;

  const fmtDate = (iso) => { const d = new Date(iso + "T00:00:00"); return { day: d.getDate(), mon: d.toLocaleString("en", { month: "short" }), full: d.toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long", year: "numeric" }) }; };
  const workshopCard = (w) => { const d = fmtDate(w.date); return `
    <article class="card workshop fade-in">
      <div class="date-box"><strong>${d.day}</strong><span>${d.mon}</span></div>
      <div>
        <span class="badge gold">${esc(w.fee)}</span>
        <h3>${esc(w.title)}</h3>
        <div class="meta">🗓 ${d.full} · ⏰ ${esc(w.time)} · 💻 ${esc(w.mode)}<br>👥 ${esc(w.audience)}</div>
        <p>${esc(w.text)}</p>
        <a class="btn btn-primary btn-sm" href="register.html?workshop=${encodeURIComponent(w.id)}">Reserve a Seat</a>
      </div>
    </article>`; };
  const personCard = (p, role) => `
    <article class="card person fade-in"><div class="avatar">${esc(initials(p.name))}</div>
      <h3>${esc(p.name)}</h3><div class="role">${esc(role)}</div><p>${esc(p.bio)}</p></article>`;
  const quoteCard = (t) => `
    <article class="card quote fade-in"><p>${esc(t.text)}</p><div class="who">${esc(t.name)}<small>${esc(t.course)}</small></div></article>`;

  const fill = (sel, html) => { const el = $(sel); if (el) el.innerHTML = html; };
  const upcoming = () => WORKSHOPS.slice().sort((a, b) => a.date.localeCompare(b.date));

  /* ---------- Courses page: search / filter / sort ---------- */
  function initCourseBrowser() {
    const root = $("#course-browser");
    if (!root) return;
    const fixed = root.dataset.categories ? root.dataset.categories.split(",") : null;
    const pool = fixed ? COURSES.filter((c) => fixed.includes(c.category)) : COURSES;
    const opts = (arr) => arr.map(([v, l]) => `<option value="${esc(v)}">${esc(l)}</option>`).join("");
    const uniq = (a) => [...new Set(a)];
    const cats = CATEGORIES.filter((c) => pool.some((p) => p.category === c.id));
    const classes = uniq(pool.map((c) => c.classLevel));
    const subjects = uniq(pool.map((c) => c.subject)).sort();
    const teachers = uniq(pool.map((c) => c.teacher)).map(teacherById);

    root.innerHTML = `
      <div class="filters">
        <div class="search"><label for="f-search">Search courses</label><input id="f-search" type="search" placeholder="Search by name, subject, code or teacher…"></div>
        <div><label for="f-cat">Category</label><select id="f-cat"><option value="">All categories</option>${opts(cats.map((c) => [c.id, c.name]))}</select></div>
        <div><label for="f-class">Class</label><select id="f-class"><option value="">All classes</option>${opts(classes.map((c) => [c, c]))}</select></div>
        <div><label for="f-subject">Subject</label><select id="f-subject"><option value="">All subjects</option>${opts(subjects.map((s) => [s, s]))}</select></div>
        <div><label for="f-teacher">Teacher</label><select id="f-teacher"><option value="">All teachers</option>${opts(teachers.map((t) => [t.id, t.name]))}</select></div>
      </div>
      <div class="result-count"><span id="f-count"></span>
        <span><label for="f-sort" style="font-size:.85rem;margin-right:6px">Sort by</label>
        <select id="f-sort" style="width:auto;padding:8px 12px"><option value="category">Category</option><option value="name">Name (A–Z)</option><option value="name-desc">Name (Z–A)</option><option value="teacher">Teacher</option></select></span>
      </div>
      <div id="f-results"></div>`;

    const ids = ["search", "cat", "class", "subject", "teacher", "sort"];
    const el = Object.fromEntries(ids.map((k) => [k, $("#f-" + k)]));
    if (params.get("category") && cats.some((c) => c.id === params.get("category"))) el.cat.value = params.get("category");
    if (params.get("q")) el.search.value = params.get("q");
    if (cats.length < 2) el.cat.closest("div").style.display = "none";

    function update() {
      const q = el.search.value.trim().toLowerCase();
      let list = pool.filter((c) =>
        (!el.cat.value || c.category === el.cat.value) &&
        (!el.class.value || c.classLevel === el.class.value) &&
        (!el.subject.value || c.subject === el.subject.value) &&
        (!el.teacher.value || c.teacher === el.teacher.value) &&
        (!q || [c.name, c.subject, c.code, c.classLevel, teacherById(c.teacher).name, catById(c.category).name].join(" ").toLowerCase().includes(q)));
      const sort = el.sort.value;
      const by = { name: (a, b) => a.name.localeCompare(b.name), "name-desc": (a, b) => b.name.localeCompare(a.name),
        teacher: (a, b) => teacherById(a.teacher).name.localeCompare(teacherById(b.teacher).name) };
      $("#f-count").textContent = `Showing ${list.length} of ${pool.length} courses`;
      const out = $("#f-results");
      if (!list.length) { out.innerHTML = `<div class="empty"><h3>No courses found</h3><p>Try a different search or clear the filters.</p></div>`; return; }
      if (sort === "category") {
        out.innerHTML = cats.map((cat) => {
          const items = list.filter((c) => c.category === cat.id);
          return items.length ? `<section class="cat-group"><h2>${esc(cat.name)} <small>${items.length} course${items.length > 1 ? "s" : ""}</small></h2><div class="grid grid-3">${items.map(courseCard).join("")}</div></section>` : "";
        }).join("");
      } else {
        out.innerHTML = `<div class="grid grid-3">${list.sort(by[sort]).map(courseCard).join("")}</div>`;
      }
      observe();
    }
    ids.forEach((k) => el[k].addEventListener(k === "search" ? "input" : "change", update));
    update();
  }

  /* ---------- Subject table on category pages ---------- */
  function initSubjectTables() {
    document.querySelectorAll("[data-subject-table]").forEach((el) => {
      const [cat, group] = el.dataset.subjectTable.split("|");
      const list = COURSES.filter((c) => c.category === cat && (!group || c.group === group));
      const hasCode = list.some((c) => c.code);
      el.innerHTML = `<table class="subject-table"><thead><tr><th>Subject</th>${hasCode ? "<th>Code</th>" : ""}<th>Teacher</th><th></th></tr></thead><tbody>
        ${list.map((c) => `<tr><td><a href="course.html?id=${encodeURIComponent(c.id)}">${esc(c.subject)}</a></td>${hasCode ? `<td>${esc(c.code || "—")}</td>` : ""}<td>${esc(teacherById(c.teacher).name)}</td><td style="text-align:right"><a class="btn btn-outline btn-sm" href="course.html?id=${encodeURIComponent(c.id)}">Details</a></td></tr>`).join("")}
      </tbody></table>`;
    });
  }

  /* ---------- Single course page ---------- */
  function initCourseDetail() {
    const root = $("#course-detail");
    if (!root) return;
    const c = COURSES.find((x) => x.id === params.get("id"));
    if (!c) {
      fill("#course-banner", `<h1>Course not found</h1><p>The course you are looking for does not exist.</p><div class="btn-row" style="justify-content:center;margin-top:20px"><a class="btn btn-gold" href="courses.html">Browse all courses</a></div>`);
      root.innerHTML = "";
      return;
    }
    const cat = catById(c.category), t = teacherById(c.teacher);
    document.title = `${c.name} | AEH Education Hub`;
    fill("#course-banner", `<div class="breadcrumb"><a href="index.html">Home</a> / <a href="courses.html">Courses</a> / <a href="${cat.page}">${esc(cat.name)}</a></div>
      <h1>${esc(c.name)}</h1><p>${esc(c.classLevel)} · ${esc(c.subject)}</p>`);
    const li = (a) => a.map((x) => `<li>${esc(x)}</li>`).join("");
    root.innerHTML = `
      <div class="detail-grid">
        <div>
          <div class="detail-block"><h2>Course Description</h2><p>${esc(c.description)}</p></div>
          <div class="detail-block"><h2>Syllabus</h2><ol class="syllabus">${li(c.syllabus)}</ol></div>
          <div class="detail-block"><h2>Learning Objectives</h2><ul class="check-list">${li(c.objectives)}</ul></div>
          <div class="detail-block"><h2>Resources Included</h2><ul class="check-list">${li(c.resources)}</ul></div>
          <div class="detail-block card person" style="text-align:left;display:flex;gap:20px;align-items:center">
            <div class="avatar" style="margin:0;flex:0 0 90px;width:90px;height:90px;font-size:2rem">${esc(initials(t.name))}</div>
            <div><span class="eyebrow">Your Teacher</span><h3>${esc(t.name)}</h3><div class="role">${esc(t.subjects || "")}</div><p style="margin:0">${esc(t.bio || "")}</p></div>
          </div>
        </div>
        <aside class="card sticky">
          <span class="badge">${esc(cat.name)}</span>
          <div class="fee">${esc(c.fee)}</div>
          <ul class="info-list">
            <li><span>Course</span><span>${esc(c.name)}</span></li>
            <li><span>Subject</span><span>${esc(c.subject)}</span></li>
            ${c.code ? `<li><span>Syllabus code</span><span>${esc(c.code)}</span></li>` : ""}
            <li><span>Class / Grade</span><span>${esc(c.classLevel)}</span></li>
            <li><span>Teacher</span><span>${esc(t.name)}</span></li>
            <li><span>Duration</span><span>${esc(c.duration)}</span></li>
            <li><span>Schedule</span><span>${esc(c.schedule)}</span></li>
            <li><span>Recorded lectures</span><span>${c.recorded ? "✓ Available" : "Live classes only"}</span></li>
          </ul>
          <div class="btn-row" style="margin-top:22px"><a class="btn btn-primary" style="flex:1;justify-content:center" href="register.html?course=${encodeURIComponent(c.id)}">Register for this Course</a></div>
          <p style="font-size:.82rem;color:var(--muted);margin:14px 0 0;text-align:center">Questions? <a href="contact.html">Contact us</a></p>
        </aside>
      </div>
      <h2 style="margin-top:70px">More in ${esc(cat.name)}</h2>
      <div class="grid grid-3">${COURSES.filter((x) => x.category === c.category && x.id !== c.id).slice(0, 3).map(courseCard).join("")}</div>`;
  }

  /* ---------- Forms: registration and contact submissions are saved to Supabase ---------- */
  function initForms() {
    const reg = $("#register-form");
    if (reg) {
      const sel = $("#reg-course");
      sel.innerHTML = `<option value="">Select a course or workshop</option>` +
        CATEGORIES.map((cat) => `<optgroup label="${esc(cat.name)}">${COURSES.filter((c) => c.category === cat.id).map((c) => `<option value="${esc(c.id)}">${esc(c.name)}</option>`).join("")}</optgroup>`).join("") +
        `<optgroup label="Workshops">${WORKSHOPS.map((w) => `<option value="${esc(w.id)}">${esc(w.title)}</option>`).join("")}</optgroup>`;
      const pre = params.get("course") || params.get("workshop");
      if (pre) sel.value = pre;
    }
    const val = (form, name) => (form.elements[name] ? form.elements[name].value.trim() : "") || null;
    const builders = {
      register: (f) => {
        const id = val(f, "course"), item = COURSES.find((c) => c.id === id) || WORKSHOPS.find((w) => w.id === id);
        return ["registrations", { student_name: val(f, "name"), parent_name: val(f, "parent"), email: val(f, "email"), phone: val(f, "phone"),
          class_level: val(f, "class"), city: val(f, "city"), course_id: id, course_name: item ? item.name || item.title : null,
          preferred_time: val(f, "time"), source: val(f, "source"), notes: val(f, "notes") }];
      },
      contact: (f) => ["contact_messages", { name: val(f, "name"), email: val(f, "email"), phone: val(f, "phone"), subject: val(f, "subject"), message: val(f, "message") }]
    };
    const THANKS = {
      register: "Thank you for registering! Our team will contact you within 24 hours to confirm your enrolment.",
      contact: "Thank you for your message! We will get back to you shortly."
    };
    const FAIL = `Sorry, we couldn't send your form. Please check your connection and try again, or email us at ${SITE.email}.`;

    async function save(table, row) {
      const res = await fetch(`${SITE.supabase.url}/rest/v1/${table}`, {
        method: "POST",
        headers: { apikey: SITE.supabase.key, "Content-Type": "application/json", Prefer: "return=minimal" },
        body: JSON.stringify(row)
      });
      if (!res.ok) throw new Error(`Save failed (${res.status}): ${await res.text()}`);
    }

    document.querySelectorAll("form[data-form]").forEach((form) => {
      form.addEventListener("submit", async (e) => {
        e.preventDefault();
        const msg = form.querySelector(".form-msg");
        const show = (text, error) => { msg.className = "form-msg show" + (error ? " error" : ""); msg.textContent = text; };
        if (!form.checkValidity()) { form.reportValidity(); return; }
        const kind = form.dataset.form;
        if (kind === "login") { show("The portal is coming soon. Please contact AEH Education Hub for access details.", true); return; }
        if (form.elements.website && form.elements.website.value) { show(THANKS[kind]); form.reset(); return; } // spam bot filled the hidden field
        const btn = form.querySelector('button[type="submit"]'), label = btn.textContent;
        btn.disabled = true; btn.textContent = "Sending…";
        try {
          const [table, row] = builders[kind](form);
          await save(table, row);
          show(THANKS[kind]);
          form.reset();
        } catch (err) {
          console.error(err);
          show(FAIL, true);
        } finally {
          btn.disabled = false; btn.textContent = label;
        }
      });
    });
  }

  /* ---------- Scroll fade-in ---------- */
  let io;
  function observe() {
    if (!("IntersectionObserver" in window)) { document.querySelectorAll(".fade-in").forEach((e) => e.classList.add("visible")); return; }
    io = io || new IntersectionObserver((entries) => entries.forEach((en) => { if (en.isIntersecting) { en.target.classList.add("visible"); io.unobserve(en.target); } }), { threshold: .1 });
    document.querySelectorAll(".fade-in:not(.visible)").forEach((e) => io.observe(e));
  }

  /* ---------- Boot ---------- */
  renderHeader();
  renderFooter();
  fill("#featured-courses", FEATURED_IDS.map((id) => COURSES.find((c) => c.id === id)).filter(Boolean).map(courseCard).join(""));
  fill("#category-cards", CATEGORIES.map((c, i) => `
    <a class="card cat-card fade-in" href="${c.page}"><div class="icon">${["🎓", "📘", "📗", "🔬", "🏛", "✏️", "💻"][i] || "📚"}</div>
      <h3>${esc(c.name)}</h3><p>${esc(c.blurb)}</p><span class="more">${COURSES.filter((x) => x.category === c.id).length} courses →</span></a>`).join(""));
  fill("#workshop-list", upcoming().map(workshopCard).join(""));
  fill("#workshop-preview", upcoming().slice(0, 2).map(workshopCard).join(""));
  fill("#director-list", DIRECTORS.map((d) => personCard(d, d.role)).join(""));
  fill("#teacher-list", TEACHERS.map((t) => personCard(t, t.subjects)).join(""));
  fill("#teacher-preview", TEACHERS.slice(0, 4).map((t) => personCard(t, t.subjects)).join(""));
  fill("#testimonial-list", TESTIMONIALS.map(quoteCard).join(""));
  fill("#stat-courses", COURSES.length + "+");
  fill("#stat-teachers", TEACHERS.length + "+");
  document.querySelectorAll("[data-socials]").forEach((e) => (e.innerHTML = socialLinks()));
  document.querySelectorAll("[data-site]").forEach((e) => {
    const k = e.dataset.site; e.textContent = SITE[k];
    if (e.tagName === "A") e.href = k === "email" ? "mailto:" + SITE.email : k === "phone" ? "tel:" + SITE.phone.replace(/\s/g, "") : e.href;
  });
  initCourseBrowser();
  initSubjectTables();
  initCourseDetail();
  initForms();
  observe();
})();
