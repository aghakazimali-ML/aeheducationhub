/* Student, teacher and admin portals. Depends on data.js, main.js and vendor/supabase.js.
   Security is enforced by Supabase row-level security; this file only decides what to show. */
(function () {
  const sb = window.supabase.createClient(SITE.supabase.url, SITE.supabase.key);
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
  const course = (id) => COURSES.find((c) => c.id === id) || { id, name: id, classLevel: "", schedule: "" };
  const PORTAL = { student: "student-portal.html", teacher: "teacher-portal.html", admin: "admin.html" };
  const KINDS = { lecture: "Recorded lecture", notes: "Notes", assignment: "Assignment", past_paper: "Past paper", link: "Link" };
  const today = () => new Date().toISOString().slice(0, 10);
  const fmtDate = (d) => new Date(d.length === 10 ? d + "T00:00:00" : d).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
  const courseOptions = (selected) => CATEGORIES.map((cat) => `<optgroup label="${esc(cat.name)}">${COURSES.filter((c) => c.category === cat.id)
    .map((c) => `<option value="${esc(c.id)}"${c.id === selected ? " selected" : ""}>${esc(c.name)}</option>`).join("")}</optgroup>`).join("");

  function note(el, text, error) {
    if (!el) return;
    el.className = "form-msg show" + (error ? " error" : "");
    el.textContent = text;
  }
  // Turn Supabase errors into messages a student or teacher can act on.
  function friendly(err) {
    const m = (err && (err.message || err.error_description)) || String(err);
    if (/Invalid login credentials/i.test(m)) return "Incorrect email or password.";
    if (/Email not confirmed/i.test(m)) return "Please confirm your email first: open the link we sent to your inbox.";
    if (/User already registered/i.test(m)) return "An account with this email already exists. Sign in, or reset your password.";
    if (/rate limit|too many/i.test(m)) return "Too many attempts. Please wait a few minutes and try again.";
    if (/Password should be/i.test(m)) return "Please choose a stronger password (at least 8 characters).";
    if (/Failed to fetch|NetworkError/i.test(m)) return "Can't reach the server. Check your internet connection and try again.";
    if (/duplicate key/i.test(m)) return "That already exists.";
    if (/exceed the maximum/i.test(m)) return "Marks cannot be more than the maximum for this test.";
    if (/row-level security|permission denied/i.test(m)) return "You don't have permission to do that.";
    return m;
  }
  const must = ({ data, error }) => { if (error) throw error; return data; };
  async function busy(btn, fn) {
    const label = btn.textContent;
    btn.disabled = true; btn.textContent = "Please wait…";
    try { return await fn(); } finally { btn.disabled = false; btn.textContent = label; }
  }

  async function currentProfile() {
    const { data: { session } } = await sb.auth.getSession();
    if (!session) return null;
    const { data } = await sb.from("profiles").select("*").eq("id", session.user.id).maybeSingle();
    return data ? Object.assign(data, { email: data.email || session.user.email }) : null;
  }
  const isPendingTeacher = (p) => p.role === "student" && p.requested_role === "teacher";

  /* ================= Login / sign-up / forgot password ================= */
  async function initLogin(root) {
    const role = root.dataset.role; // "student" or "teacher"
    const loginPage = role === "teacher" ? "teacher-login.html" : "student-login.html";
    const existing = await currentProfile();
    if (existing && !(role === "teacher" && isPendingTeacher(existing))) { location.replace(PORTAL[existing.role]); return; }

    $$(".auth-tab", root).forEach((t) => t.addEventListener("click", () => showPanel(t.dataset.panel)));
    function showPanel(name) {
      $$(".auth-tab", root).forEach((t) => t.classList.toggle("active", t.dataset.panel === name));
      $$(".auth-panel", root).forEach((p) => (p.hidden = p.dataset.panel !== name));
    }
    $$("[data-goto]", root).forEach((a) => a.addEventListener("click", (e) => { e.preventDefault(); showPanel(a.dataset.goto); }));
    if (location.hash === "#signup") showPanel("signup");

    $("#signin-form", root).addEventListener("submit", async (e) => {
      e.preventDefault();
      const f = e.target, msg = $(".form-msg", f);
      if (!f.checkValidity()) return f.reportValidity();
      await busy($("button[type=submit]", f), async () => {
        const { error } = await sb.auth.signInWithPassword({ email: f.email.value.trim(), password: f.password.value });
        if (error) return note(msg, friendly(error), true);
        const p = await currentProfile();
        if (!p) return note(msg, "Your account profile could not be loaded. Please contact AEH Education Hub.", true);
        if (role === "teacher" && isPendingTeacher(p)) {
          await sb.auth.signOut();
          return note(msg, "Your teacher account is waiting for approval by AEH Education Hub. You'll be able to sign in here once it's approved.", true);
        }
        location.replace(PORTAL[p.role]);
      });
    });

    $("#signup-form", root).addEventListener("submit", async (e) => {
      e.preventDefault();
      const f = e.target, msg = $(".form-msg", f);
      if (!f.checkValidity()) return f.reportValidity();
      if (f.password.value !== f.confirm.value) return note(msg, "The two passwords don't match.", true);
      await busy($("button[type=submit]", f), async () => {
        const { data, error } = await sb.auth.signUp({
          email: f.email.value.trim(), password: f.password.value,
          options: { data: { full_name: f.full_name.value.trim(), phone: f.phone.value.trim(), requested_role: role },
                     emailRedirectTo: new URL(loginPage, location.href).href }
        });
        if (error) return note(msg, friendly(error), true);
        if (data.user && data.user.identities && data.user.identities.length === 0) return note(msg, friendly({ message: "User already registered" }), true);
        f.reset();
        if (data.session && role === "student") { location.replace(PORTAL.student); return; }
        note(msg, role === "teacher"
          ? "Request sent! Confirm your email using the link we sent you. AEH Education Hub will then approve your teacher account."
          : "Account created! Check your email and click the confirmation link, then sign in here.");
      });
    });

    $("#forgot-form", root).addEventListener("submit", async (e) => {
      e.preventDefault();
      const f = e.target, msg = $(".form-msg", f);
      if (!f.checkValidity()) return f.reportValidity();
      await busy($("button[type=submit]", f), async () => {
        const { error } = await sb.auth.resetPasswordForEmail(f.email.value.trim(), { redirectTo: new URL("reset-password.html", location.href).href });
        if (error) return note(msg, friendly(error), true);
        note(msg, "If an account exists for this email, we've sent a link to reset your password.");
      });
    });
  }

  /* ================= Reset password (link from email) ================= */
  async function initReset(root) {
    const f = $("#reset-form", root), msg = $(".form-msg", f);
    const { data: { session } } = await sb.auth.getSession();
    const ready = () => { f.hidden = false; $("#reset-wait", root).hidden = true; };
    if (session) ready();
    sb.auth.onAuthStateChange((event) => { if (event === "PASSWORD_RECOVERY" || event === "SIGNED_IN") ready(); });
    setTimeout(() => { if (f.hidden) $("#reset-wait", root).textContent = "This reset link is invalid or has expired. Please request a new one from the login page."; }, 4000);
    f.addEventListener("submit", async (e) => {
      e.preventDefault();
      if (!f.checkValidity()) return f.reportValidity();
      if (f.password.value !== f.confirm.value) return note(msg, "The two passwords don't match.", true);
      await busy($("button[type=submit]", f), async () => {
        const { error } = await sb.auth.updateUser({ password: f.password.value });
        if (error) return note(msg, friendly(error), true);
        note(msg, "Password updated. Taking you to your portal…");
        const p = await currentProfile();
        setTimeout(() => location.replace(p ? PORTAL[p.role] : "student-login.html"), 1200);
      });
    });
  }

  /* ================= Portal shell ================= */
  async function initPortal(root) {
    const kind = root.dataset.portal;
    const allowed = { student: ["student"], teacher: ["teacher", "admin"], admin: ["admin"] }[kind];
    const me = await currentProfile();
    if (!me) { location.replace(kind === "student" ? "student-login.html" : "teacher-login.html"); return; }
    if (!allowed.includes(me.role)) { location.replace(PORTAL[me.role]); return; }

    const ctx = { me, root };
    const tabs = { student: studentTabs, teacher: teacherTabs, admin: adminTabs }[kind](ctx);
    const links = me.role === "admin" ? `<a class="btn btn-outline btn-sm" href="${kind === "admin" ? "teacher-portal.html" : "admin.html"}">${kind === "admin" ? "Teacher view" : "Admin panel"}</a>` : "";
    root.innerHTML = `
      <div class="portal-head">
        <div><span class="eyebrow">${esc({ student: "Student Portal", teacher: "Teacher Portal", admin: "Admin Panel" }[kind])}</span>
          <h1>Welcome, ${esc(me.full_name || me.email)}</h1></div>
        <div class="btn-row">${links}<button class="btn btn-outline btn-sm" id="sign-out">Sign out</button></div>
      </div>
      ${ctx.toolbar || ""}
      <div class="portal-shell">
        <nav class="portal-nav">${tabs.map((t) => `<button data-tab="${t.id}">${esc(t.label)}</button>`).join("")}</nav>
        <section class="portal-main" id="portal-main"></section>
      </div>`;
    $("#sign-out").addEventListener("click", async () => { await sb.auth.signOut(); location.replace(kind === "student" ? "student-login.html" : "teacher-login.html"); });

    // Renders run one after another, so a slow earlier render can never overwrite a newer one.
    let current = location.hash.slice(1), queue = Promise.resolve(), pending = 0;
    const main = $("#portal-main");
    function show(id) {
      pending++; main.dataset.busy = "1";
      queue = queue.then(async () => {
        const tab = tabs.find((t) => t.id === id) || tabs[0];
        current = tab.id;
        history.replaceState(null, "", "#" + tab.id);
        $$(".portal-nav button").forEach((b) => b.classList.toggle("active", b.dataset.tab === tab.id));
        main.innerHTML = `<p class="muted">Loading…</p>`;
        try { await tab.render(main); } catch (err) { console.error(err); main.innerHTML = `<div class="form-msg show error">${esc(friendly(err))}</div>`; }
      }).finally(() => { if (--pending === 0) main.dataset.busy = "0"; });
      return queue;
    }
    ctx.refresh = () => show(current);
    $$(".portal-nav button").forEach((b) => b.addEventListener("click", () => show(b.dataset.tab)));
    if (ctx.onToolbar) ctx.onToolbar(() => show(current)).catch((err) => { // waits for the course list, then renders
      console.error(err); main.innerHTML = `<div class="form-msg show error">${esc(friendly(err))}</div>`; main.dataset.busy = "0";
    });
    else show(current);
  }

  const empty = (title, text) => `<div class="empty-box"><h3>${esc(title)}</h3><p>${text}</p></div>`;
  const table = (heads, rows) => `<div class="table-wrap"><table class="data-table"><thead><tr>${heads.map((h) => `<th>${esc(h)}</th>`).join("")}</tr></thead><tbody>${rows.join("")}</tbody></table></div>`;
  async function namesFor(ids) {
    if (!ids.length) return {};
    const rows = must(await sb.from("profiles").select("id, full_name, email, phone, role").in("id", [...new Set(ids)]));
    return Object.fromEntries(rows.map((r) => [r.id, r]));
  }
  async function openFile(path) {
    const { data, error } = await sb.storage.from("course-files").createSignedUrl(path, 3600);
    if (error) return alert(friendly(error));
    window.open(data.signedUrl, "_blank", "noopener");
  }
  function resourceItem(r, canDelete) {
    const action = r.file_path
      ? `<button class="btn btn-primary btn-sm" data-open="${esc(r.file_path)}">${r.kind === "lecture" ? "Watch" : "Open file"}</button>`
      : `<a class="btn btn-primary btn-sm" href="${esc(r.url)}" target="_blank" rel="noopener">${r.kind === "lecture" ? "Watch" : "Open link"}</a>`;
    return `<li class="resource"><div><span class="badge">${esc(KINDS[r.kind])}</span><b>${esc(r.title)}</b>
      ${r.description ? `<p>${esc(r.description)}</p>` : ""}<small class="muted">Added ${fmtDate(r.created_at)}</small></div>
      <div class="btn-row">${action}${canDelete ? `<button class="btn btn-outline btn-sm" data-del-resource="${r.id}">Delete</button>` : ""}</div></li>`;
  }
  const bindOpen = (el) => $$("[data-open]", el).forEach((b) => b.addEventListener("click", () => openFile(b.dataset.open)));

  function profileTab(ctx) {
    return { id: "profile", label: "My Profile", render: async (el) => {
      const me = ctx.me;
      el.innerHTML = `<h2>My Profile</h2>
        <form class="card form-card" id="profile-form" style="max-width:none"><div class="form-grid">
          <div><label>Full name</label><input name="full_name" value="${esc(me.full_name)}" required maxlength="120"></div>
          <div><label>Phone / WhatsApp</label><input name="phone" value="${esc(me.phone)}" maxlength="40"></div>
          <div class="full"><label>Email</label><input value="${esc(me.email)}" disabled></div></div>
          <button class="btn btn-primary" type="submit" style="margin-top:16px">Save changes</button><div class="form-msg"></div></form>
        <h2 style="margin-top:34px">Change Password</h2>
        <form class="card form-card" id="password-form" style="max-width:none"><div class="form-grid">
          <div><label>New password</label><input name="password" type="password" minlength="8" required autocomplete="new-password"></div>
          <div><label>Confirm new password</label><input name="confirm" type="password" minlength="8" required autocomplete="new-password"></div></div>
          <button class="btn btn-primary" type="submit" style="margin-top:16px">Update password</button><div class="form-msg"></div></form>`;
      $("#profile-form").addEventListener("submit", async (e) => {
        e.preventDefault(); const f = e.target, msg = $(".form-msg", f);
        await busy($("button", f), async () => {
          const { error } = await sb.from("profiles").update({ full_name: f.full_name.value.trim(), phone: f.phone.value.trim() || null }).eq("id", me.id);
          if (error) return note(msg, friendly(error), true);
          me.full_name = f.full_name.value.trim(); me.phone = f.phone.value.trim();
          $(".portal-head h1").textContent = "Welcome, " + me.full_name;
          note(msg, "Profile saved.");
        });
      });
      $("#password-form").addEventListener("submit", async (e) => {
        e.preventDefault(); const f = e.target, msg = $(".form-msg", f);
        if (!f.checkValidity()) return f.reportValidity();
        if (f.password.value !== f.confirm.value) return note(msg, "The two passwords don't match.", true);
        await busy($("button", f), async () => {
          const { error } = await sb.auth.updateUser({ password: f.password.value });
          if (error) return note(msg, friendly(error), true);
          f.reset(); note(msg, "Password updated.");
        });
      });
    } };
  }

  /* ================= Student portal ================= */
  function studentTabs(ctx) {
    const uid = ctx.me.id;
    let cache;
    async function load() {
      if (cache) return cache;
      const enr = must(await sb.from("enrollments").select("course_id, status").eq("student_id", uid));
      const ids = enr.filter((e) => e.status === "active").map((e) => e.course_id);
      if (!ids.length) return (cache = { enr, ids, settings: {}, teachers: {} });
      const [settings, ct] = await Promise.all([
        sb.from("course_settings").select("*").in("course_id", ids).then(must),
        sb.from("course_teachers").select("course_id, teacher_id").in("course_id", ids).then(must)
      ]);
      const names = await namesFor(ct.map((t) => t.teacher_id));
      const teachers = {};
      ct.forEach((t) => (teachers[t.course_id] = teachers[t.course_id] || []).push(names[t.teacher_id] ? names[t.teacher_id].full_name : "Teacher"));
      return (cache = { enr, ids, settings: Object.fromEntries(settings.map((s) => [s.course_id, s])), teachers });
    }
    const notEnrolled = () => empty("You're not enrolled in any course yet",
      `Once AEH Education Hub confirms your registration, your courses will appear here. <a href="register.html">Register for a course</a> or <a href="contact.html">contact us</a>.`);

    return [
      { id: "courses", label: "My Courses", render: async (el) => {
        const d = await load();
        if (!d.ids.length) return (el.innerHTML = `<h2>My Courses</h2>${notEnrolled()}`);
        el.innerHTML = `<h2>My Courses</h2><div class="grid grid-2">${d.ids.map((id) => {
          const c = course(id), s = d.settings[id] || {};
          return `<article class="card"><span class="badge">${esc(c.classLevel)}</span><h3>${esc(c.name)}</h3>
            <ul class="info-list">
              <li><span>Teacher</span><span>${esc((d.teachers[id] || ["To be announced"]).join(", "))}</span></li>
              <li><span>Schedule</span><span>${esc(s.schedule_note || c.schedule || "To be announced")}</span></li>
              <li><span>Recorded lectures</span><span>${c.recorded === false ? "Live classes only" : "Available"}</span></li></ul>
            <div class="btn-row" style="margin-top:18px">${s.meeting_url ? `<a class="btn btn-primary btn-sm" href="${esc(s.meeting_url)}" target="_blank" rel="noopener">Join live class</a>` : `<span class="muted">Class link will be shared by your teacher.</span>`}
              <a class="btn btn-outline btn-sm" href="course.html?id=${encodeURIComponent(id)}">Course details</a></div></article>`;
        }).join("")}</div>`;
      } },
      { id: "announcements", label: "Announcements", render: async (el) => {
        const d = await load();
        if (!d.ids.length) return (el.innerHTML = `<h2>Announcements</h2>${notEnrolled()}`);
        const rows = must(await sb.from("announcements").select("*").in("course_id", d.ids).order("created_at", { ascending: false }).limit(100));
        el.innerHTML = `<h2>Announcements</h2>` + (rows.length ? rows.map((a) => `<article class="card announcement"><span class="badge">${esc(course(a.course_id).name)}</span>
          <h3>${esc(a.title)}</h3><p>${esc(a.body)}</p><small class="muted">${fmtDate(a.created_at)}</small></article>`).join("") : empty("No announcements yet", "Your teachers' updates will appear here."));
      } },
      { id: "resources", label: "Lectures & Notes", render: async (el) => {
        const d = await load();
        if (!d.ids.length) return (el.innerHTML = `<h2>Lectures & Notes</h2>${notEnrolled()}`);
        const rows = must(await sb.from("resources").select("*").in("course_id", d.ids).order("created_at", { ascending: false }));
        el.innerHTML = `<h2>Lectures & Notes</h2>` + (rows.length ? d.ids.map((id) => {
          const items = rows.filter((r) => r.course_id === id);
          return items.length ? `<h3 class="group-title">${esc(course(id).name)}</h3><ul class="resource-list">${items.map((r) => resourceItem(r, false)).join("")}</ul>` : "";
        }).join("") : empty("Nothing uploaded yet", "Recorded lectures, notes and past papers from your teachers will appear here."));
        bindOpen(el);
      } },
      { id: "progress", label: "My Progress", render: async (el) => {
        const d = await load();
        if (!d.ids.length) return (el.innerHTML = `<h2>My Progress</h2>${notEnrolled()}`);
        const [results, att] = await Promise.all([
          sb.from("results").select("marks, remarks, assessments(title, held_on, max_marks, course_id)").eq("student_id", uid).then(must),
          sb.from("attendance").select("course_id, present").eq("student_id", uid).then(must)
        ]);
        const attCards = d.ids.map((id) => {
          const a = att.filter((x) => x.course_id === id), p = a.filter((x) => x.present).length;
          return `<div class="card stat-card"><small>${esc(course(id).name)}</small><strong>${a.length ? Math.round((p / a.length) * 100) + "%" : "—"}</strong><span class="muted">${a.length ? `${p} of ${a.length} classes attended` : "No attendance yet"}</span></div>`;
        }).join("");
        const res = results.filter((r) => r.assessments).sort((a, b) => b.assessments.held_on.localeCompare(a.assessments.held_on));
        el.innerHTML = `<h2>Attendance</h2><div class="grid grid-3">${attCards}</div>
          <h2 style="margin-top:34px">Test Results</h2>` + (res.length ? table(["Date", "Course", "Test", "Marks", "%", "Remarks"], res.map((r) => {
          const pct = Math.round((r.marks / r.assessments.max_marks) * 100);
          return `<tr><td>${fmtDate(r.assessments.held_on)}</td><td>${esc(course(r.assessments.course_id).name)}</td><td>${esc(r.assessments.title)}</td>
            <td>${Number(r.marks)} / ${Number(r.assessments.max_marks)}</td><td><span class="pill ${pct >= 70 ? "good" : pct >= 50 ? "ok" : "low"}">${pct}%</span></td><td>${esc(r.remarks || "")}</td></tr>`;
        })) : empty("No results yet", "Marks from your tests will appear here once your teacher enters them."));
      } },
      profileTab(ctx)
    ];
  }

  /* ================= Teacher portal ================= */
  function teacherTabs(ctx) {
    const state = { course: null, courses: [] };
    ctx.toolbar = `<div class="portal-toolbar card"><label for="course-pick">Course</label><select id="course-pick"><option>Loading…</option></select></div>`;
    ctx.onToolbar = async (rerender) => {
      const pick = $("#course-pick");
      const rows = must(await sb.from("course_teachers").select("course_id").eq("teacher_id", ctx.me.id));
      state.courses = rows.map((r) => r.course_id);
      if (!state.courses.length) { pick.innerHTML = `<option>No courses assigned</option>`; pick.disabled = true; rerender(); return; }
      const saved = sessionStorage.getItem("aeh-course");
      state.course = state.courses.includes(saved) ? saved : state.courses[0];
      pick.innerHTML = state.courses.map((id) => `<option value="${esc(id)}"${id === state.course ? " selected" : ""}>${esc(course(id).name)}</option>`).join("");
      pick.addEventListener("change", () => { state.course = pick.value; sessionStorage.setItem("aeh-course", pick.value); rerender(); });
      rerender();
    };
    const noCourse = () => empty("No courses assigned yet", "AEH Education Hub will assign your courses. They will appear here once assigned.");
    async function students(c) {
      const enr = must(await sb.from("enrollments").select("student_id, status").eq("course_id", c));
      const names = await namesFor(enr.map((e) => e.student_id));
      return enr.map((e) => Object.assign({ status: e.status }, names[e.student_id] || { id: e.student_id, full_name: "Student" }))
        .sort((a, b) => (a.full_name || "").localeCompare(b.full_name || ""));
    }
    const guard = (fn) => async (el) => { if (!state.course) return (el.innerHTML = state.courses.length ? "" : noCourse()); return fn(el, state.course); };

    return [
      { id: "students", label: "Students", render: guard(async (el, c) => {
        const list = await students(c);
        el.innerHTML = `<h2>Students <small class="muted">${list.length}</small></h2>` + (list.length
          ? table(["Name", "Email", "Phone", "Status"], list.map((s) => `<tr><td>${esc(s.full_name)}</td><td><a href="mailto:${esc(s.email)}">${esc(s.email)}</a></td><td>${esc(s.phone || "—")}</td><td><span class="pill">${esc(s.status)}</span></td></tr>`))
          : empty("No students enrolled yet", "Students appear here once AEH Education Hub enrolls them in this course."));
      }) },
      { id: "announcements", label: "Announcements", render: guard(async (el, c) => {
        const rows = must(await sb.from("announcements").select("*").eq("course_id", c).order("created_at", { ascending: false }));
        el.innerHTML = `<h2>Post an Announcement</h2>
          <form class="card form-card" id="ann-form" style="max-width:none">
            <label>Title</label><input name="title" required maxlength="200">
            <label style="margin-top:12px">Message</label><textarea name="body" rows="4" maxlength="5000"></textarea>
            <button class="btn btn-primary" type="submit" style="margin-top:14px">Post to students</button><div class="form-msg"></div></form>
          <h2 style="margin-top:34px">Previous Announcements</h2>` + (rows.length ? rows.map((a) => `<article class="card announcement"><h3>${esc(a.title)}</h3><p>${esc(a.body)}</p>
            <div class="btn-row"><small class="muted">${fmtDate(a.created_at)}</small><button class="btn btn-outline btn-sm" data-del="${a.id}">Delete</button></div></article>`).join("") : empty("No announcements yet", "Posts you make here are shown to all students in this course."));
        $("#ann-form").addEventListener("submit", async (e) => {
          e.preventDefault(); const f = e.target, msg = $(".form-msg", f);
          if (!f.checkValidity()) return f.reportValidity();
          await busy($("button", f), async () => {
            const { error } = await sb.from("announcements").insert({ course_id: c, title: f.title.value.trim(), body: f.body.value.trim() });
            if (error) return note(msg, friendly(error), true);
            ctx.refresh();
          });
        });
        $$("[data-del]", el).forEach((b) => b.addEventListener("click", async () => {
          if (!confirm("Delete this announcement?")) return;
          const { error } = await sb.from("announcements").delete().eq("id", b.dataset.del);
          if (error) return alert(friendly(error));
          ctx.refresh();
        }));
      }) },
      { id: "resources", label: "Lectures & Notes", render: guard(async (el, c) => {
        const rows = must(await sb.from("resources").select("*").eq("course_id", c).order("created_at", { ascending: false }));
        el.innerHTML = `<h2>Add a Lecture or Resource</h2>
          <form class="card form-card" id="res-form" style="max-width:none"><div class="form-grid">
            <div><label>Title</label><input name="title" required maxlength="200" placeholder="e.g. Lecture 5: Kinematics"></div>
            <div><label>Type</label><select name="kind">${Object.entries(KINDS).map(([k, v]) => `<option value="${k}">${v}</option>`).join("")}</select></div>
            <div class="full"><label>Description (optional)</label><input name="description" maxlength="2000"></div>
            <div><label>Upload a file (PDF, video, slides; up to 50 MB)</label><input name="file" type="file"></div>
            <div><label>…or paste a link (YouTube, Google Drive)</label><input name="url" type="url" placeholder="https://"></div></div>
            <button class="btn btn-primary" type="submit" style="margin-top:14px">Add for students</button><div class="form-msg"></div></form>
          <h2 style="margin-top:34px">Uploaded Resources</h2>` + (rows.length ? `<ul class="resource-list">${rows.map((r) => resourceItem(r, true)).join("")}</ul>` : empty("Nothing added yet", "Lectures and notes you add here are available to every student in this course."));
        bindOpen(el);
        $("#res-form").addEventListener("submit", async (e) => {
          e.preventDefault(); const f = e.target, msg = $(".form-msg", f);
          if (!f.checkValidity()) return f.reportValidity();
          const file = f.file.files[0], url = f.url.value.trim();
          if (!file && !url) return note(msg, "Please upload a file or paste a link.", true);
          if (url && !/^https:\/\//i.test(url)) return note(msg, "Links must start with https://", true);
          if (file && file.size > 50 * 1024 * 1024) return note(msg, "That file is larger than 50 MB. Upload it to YouTube or Google Drive and paste the link instead.", true);
          await busy($("button", f), async () => {
            let path = null;
            if (file) {
              path = `${c}/${Date.now()}-${file.name.replace(/[^\w.\-]+/g, "_").slice(-100)}`;
              const up = await sb.storage.from("course-files").upload(path, file, { contentType: file.type || undefined });
              if (up.error) return note(msg, friendly(up.error), true);
            }
            const { error } = await sb.from("resources").insert({ course_id: c, title: f.title.value.trim(), kind: f.kind.value,
              description: f.description.value.trim() || null, url: file ? null : url, file_path: path });
            if (error) { if (path) await sb.storage.from("course-files").remove([path]); return note(msg, friendly(error), true); }
            ctx.refresh();
          });
        });
        $$("[data-del-resource]", el).forEach((b) => b.addEventListener("click", async () => {
          if (!confirm("Delete this resource for all students?")) return;
          const r = rows.find((x) => String(x.id) === b.dataset.delResource);
          const { error } = await sb.from("resources").delete().eq("id", r.id);
          if (error) return alert(friendly(error));
          if (r.file_path) await sb.storage.from("course-files").remove([r.file_path]);
          ctx.refresh();
        }));
      }) },
      { id: "attendance", label: "Attendance", render: guard(async (el, c) => {
        const list = await students(c);
        if (!list.length) return (el.innerHTML = `<h2>Attendance</h2>` + empty("No students enrolled yet", "You can take attendance once students are enrolled."));
        el.innerHTML = `<h2>Attendance</h2><div class="card portal-toolbar"><label>Class date</label><input type="date" id="att-date" value="${today()}" max="${today()}" style="width:auto"></div>
          <form id="att-form"><div id="att-list"></div>
          <div class="btn-row" style="margin-top:16px"><button class="btn btn-primary" type="submit">Save attendance</button>
          <button class="btn btn-outline" type="button" id="att-all">Mark all present</button></div><div class="form-msg"></div></form>`;
        async function loadDay() {
          const rows = must(await sb.from("attendance").select("student_id, present").eq("course_id", c).eq("held_on", $("#att-date").value));
          const saved = Object.fromEntries(rows.map((r) => [r.student_id, r.present]));
          $("#att-list").innerHTML = table(["Student", "Present"], list.map((s) => `<tr><td>${esc(s.full_name)}</td>
            <td><label class="switch"><input type="checkbox" data-student="${esc(s.id)}"${saved[s.id] === false ? "" : " checked"}> <span>${rows.length ? (saved[s.id] === false ? "Absent" : "Present") : "Present"}</span></label></td></tr>`));
          $$("#att-list input").forEach((i) => i.addEventListener("change", () => (i.nextElementSibling.textContent = i.checked ? "Present" : "Absent")));
          $(".form-msg", el).className = "form-msg";
        }
        $("#att-date").addEventListener("change", loadDay);
        $("#att-all").addEventListener("click", () => $$("#att-list input").forEach((i) => { i.checked = true; i.nextElementSibling.textContent = "Present"; }));
        $("#att-form").addEventListener("submit", async (e) => {
          e.preventDefault(); const msg = $(".form-msg", el), day = $("#att-date").value;
          if (!day) return note(msg, "Choose a date.", true);
          await busy($("button[type=submit]", el), async () => {
            const rows = $$("#att-list input").map((i) => ({ course_id: c, student_id: i.dataset.student, held_on: day, present: i.checked }));
            const { error } = await sb.from("attendance").upsert(rows, { onConflict: "course_id,student_id,held_on" });
            if (error) return note(msg, friendly(error), true);
            note(msg, `Attendance saved for ${fmtDate(day)}.`);
          });
        });
        await loadDay();
      }) },
      { id: "marks", label: "Tests & Marks", render: guard(async (el, c) => {
        const [tests, list] = await Promise.all([sb.from("assessments").select("*").eq("course_id", c).order("held_on", { ascending: false }).then(must), students(c)]);
        el.innerHTML = `<h2>Create a Test</h2>
          <form class="card form-card" id="test-form" style="max-width:none"><div class="form-grid">
            <div><label>Test name</label><input name="title" required maxlength="200" placeholder="e.g. Chapter 3 quiz"></div>
            <div><label>Date</label><input name="held_on" type="date" value="${today()}" required></div>
            <div><label>Total marks</label><input name="max_marks" type="number" min="1" step="0.5" required value="50"></div></div>
            <button class="btn btn-primary" type="submit" style="margin-top:14px">Create test</button><div class="form-msg"></div></form>
          <h2 style="margin-top:34px">Enter Marks</h2>` + (tests.length ? `<div class="card portal-toolbar"><label>Test</label><select id="test-pick">${tests.map((t) => `<option value="${t.id}">${esc(t.title)} (${fmtDate(t.held_on)}, out of ${Number(t.max_marks)})</option>`).join("")}</select>
            <button class="btn btn-outline btn-sm" id="test-del" type="button">Delete test</button></div><form id="marks-form" novalidate><div id="marks-list"></div>
            <button class="btn btn-primary" type="submit" style="margin-top:16px">Save marks</button><div class="form-msg"></div></form>` : empty("No tests yet", "Create a test above, then enter each student's marks."));
        $("#test-form").addEventListener("submit", async (e) => {
          e.preventDefault(); const f = e.target, msg = $(".form-msg", f);
          if (!f.checkValidity()) return f.reportValidity();
          await busy($("button", f), async () => {
            const { error } = await sb.from("assessments").insert({ course_id: c, title: f.title.value.trim(), held_on: f.held_on.value, max_marks: Number(f.max_marks.value) });
            if (error) return note(msg, friendly(error), true);
            ctx.refresh();
          });
        });
        if (!tests.length) return;
        const pick = $("#test-pick");
        async function loadTest() {
          const t = tests.find((x) => String(x.id) === pick.value);
          const res = must(await sb.from("results").select("*").eq("assessment_id", t.id));
          const by = Object.fromEntries(res.map((r) => [r.student_id, r]));
          $("#marks-list").innerHTML = list.length ? table(["Student", `Marks (out of ${Number(t.max_marks)})`, "Remarks"], list.map((s) => `<tr><td>${esc(s.full_name)}</td>
            <td><input type="number" min="0" max="${Number(t.max_marks)}" step="0.5" data-marks="${esc(s.id)}" value="${by[s.id] ? Number(by[s.id].marks) : ""}" style="max-width:120px"></td>
            <td><input data-remarks="${esc(s.id)}" maxlength="500" value="${esc(by[s.id] ? by[s.id].remarks : "")}"></td></tr>`)) : empty("No students enrolled yet", "");
          $(".form-msg", $("#marks-form")).className = "form-msg";
        }
        pick.addEventListener("change", loadTest);
        $("#test-del").addEventListener("click", async () => {
          if (!confirm("Delete this test and all its marks?")) return;
          const { error } = await sb.from("assessments").delete().eq("id", pick.value);
          if (error) return alert(friendly(error));
          ctx.refresh();
        });
        $("#marks-form").addEventListener("submit", async (e) => {
          e.preventDefault(); const msg = $(".form-msg", e.target);
          const t = tests.find((x) => String(x.id) === pick.value);
          const rows = $$("[data-marks]").filter((i) => i.value !== "").map((i) => ({ assessment_id: t.id, student_id: i.dataset.marks,
            marks: Number(i.value), remarks: ($(`[data-remarks="${i.dataset.marks}"]`).value.trim() || null) }));
          if (rows.some((r) => r.marks < 0 || r.marks > t.max_marks)) return note(msg, `Marks must be between 0 and ${Number(t.max_marks)}.`, true);
          if (!rows.length) return note(msg, "Enter at least one student's marks.", true);
          await busy($("button[type=submit]", e.target), async () => {
            const { error } = await sb.from("results").upsert(rows, { onConflict: "assessment_id,student_id" });
            if (error) return note(msg, friendly(error), true);
            note(msg, `Marks saved for ${rows.length} student${rows.length > 1 ? "s" : ""}.`);
          });
        });
        await loadTest();
      }) },
      { id: "settings", label: "Class Link & Schedule", render: guard(async (el, c) => {
        const s = must(await sb.from("course_settings").select("*").eq("course_id", c).maybeSingle()) || {};
        el.innerHTML = `<h2>Class Link & Schedule</h2><p class="muted">Students see these on their portal for ${esc(course(c).name)}.</p>
          <form class="card form-card" id="set-form" style="max-width:none">
            <label>Live class link (Zoom, Google Meet, Teams)</label><input name="meeting_url" type="url" placeholder="https://" value="${esc(s.meeting_url)}">
            <label style="margin-top:12px">Schedule</label><input name="schedule_note" maxlength="500" placeholder="${esc(course(c).schedule)}" value="${esc(s.schedule_note)}">
            <button class="btn btn-primary" type="submit" style="margin-top:14px">Save</button><div class="form-msg"></div></form>`;
        $("#set-form").addEventListener("submit", async (e) => {
          e.preventDefault(); const f = e.target, msg = $(".form-msg", f), url = f.meeting_url.value.trim();
          if (url && !/^https:\/\//i.test(url)) return note(msg, "The link must start with https://", true);
          await busy($("button", f), async () => {
            const { error } = await sb.from("course_settings").upsert({ course_id: c, meeting_url: url || null, schedule_note: f.schedule_note.value.trim() || null, updated_at: new Date().toISOString() });
            if (error) return note(msg, friendly(error), true);
            note(msg, "Saved. Students can now see this.");
          });
        });
      }) },
      profileTab(ctx)
    ];
  }

  /* ================= Admin panel ================= */
  function adminTabs(ctx) {
    const statusSelect = (table, id, value, options) => `<select data-status-table="${table}" data-id="${esc(id)}" style="width:auto;padding:6px 10px">${options.map((o) => `<option${o === value ? " selected" : ""}>${o}</option>`).join("")}</select>`;
    function bindStatus(el) {
      $$("[data-status-table]", el).forEach((s) => s.addEventListener("change", async () => {
        const t = s.dataset.statusTable;
        const q = t === "enrollments"
          ? sb.from(t).update({ status: s.value }).eq("course_id", s.dataset.id.split("|")[0]).eq("student_id", s.dataset.id.split("|")[1])
          : sb.from(t).update({ status: s.value }).eq("id", s.dataset.id);
        const { error } = await q;
        if (error) alert(friendly(error));
      }));
    }
    const allProfiles = async () => must(await sb.from("profiles").select("*").order("created_at", { ascending: false }));
    const person = (p) => p ? `${esc(p.full_name || "(no name)")}<br><small class="muted">${esc(p.email)}</small>` : "Unknown";

    return [
      { id: "users", label: "Users & Approvals", render: async (el) => {
        const users = await allProfiles();
        const pending = users.filter(isPendingTeacher);
        el.innerHTML = `<h2>Teacher Requests</h2>` + (pending.length ? table(["Name", "Phone", "Signed up", ""], pending.map((p) => `<tr><td>${person(p)}</td><td>${esc(p.phone || "—")}</td><td>${fmtDate(p.created_at)}</td>
            <td><button class="btn btn-primary btn-sm" data-approve="${esc(p.id)}">Approve as teacher</button></td></tr>`)) : `<p class="muted">No pending teacher requests.</p>`) +
          `<h2 style="margin-top:34px">All Users <small class="muted">${users.length}</small></h2><input id="user-search" type="search" placeholder="Search by name or email" style="margin-bottom:14px">
          <div id="user-table"></div>`;
        const draw = () => {
          const q = $("#user-search").value.toLowerCase();
          $("#user-table").innerHTML = table(["Name", "Phone", "Signed up", "Role"], users.filter((u) => !q || `${u.full_name} ${u.email}`.toLowerCase().includes(q)).map((u) => `<tr><td>${person(u)}</td><td>${esc(u.phone || "—")}</td><td>${fmtDate(u.created_at)}</td>
            <td><select data-role-for="${esc(u.id)}" style="width:auto;padding:6px 10px"${u.id === ctx.me.id ? " disabled" : ""}>${["student", "teacher", "admin"].map((r) => `<option${r === u.role ? " selected" : ""}>${r}</option>`).join("")}</select></td></tr>`));
          $$("[data-role-for]").forEach((s) => s.addEventListener("change", async () => {
            if (s.value === "admin" && !confirm("Give this person full admin access?")) { ctx.refresh(); return; }
            const { error } = await sb.rpc("set_user_role", { target: s.dataset.roleFor, new_role: s.value });
            if (error) { alert(friendly(error)); ctx.refresh(); }
          }));
        };
        $("#user-search").addEventListener("input", draw); draw();
        $$("[data-approve]", el).forEach((b) => b.addEventListener("click", async () => {
          const { error } = await sb.rpc("set_user_role", { target: b.dataset.approve, new_role: "teacher" });
          if (error) return alert(friendly(error));
          ctx.refresh();
        }));
      } },
      { id: "enrollments", label: "Enrollments", render: async (el) => {
        const [users, enr] = await Promise.all([allProfiles(), sb.from("enrollments").select("*").order("created_at", { ascending: false }).then(must)]);
        const by = Object.fromEntries(users.map((u) => [u.id, u]));
        const studentsList = users.filter((u) => u.role === "student").sort((a, b) => (a.full_name || "").localeCompare(b.full_name || ""));
        el.innerHTML = `<h2>Enroll a Student</h2>
          <form class="card form-card" id="enroll-form" style="max-width:none"><div class="form-grid">
            <div><label>Student</label><select name="student" required><option value="">Select a student</option>${studentsList.map((s) => `<option value="${esc(s.id)}">${esc(s.full_name || s.email)} (${esc(s.email)})</option>`).join("")}</select></div>
            <div><label>Course</label><select name="course" required><option value="">Select a course</option>${courseOptions()}</select></div></div>
            <button class="btn btn-primary" type="submit" style="margin-top:14px">Enroll</button><div class="form-msg"></div>
            <p class="muted" style="margin:10px 0 0;font-size:.85rem">Students must create an account on the Student Login page before they can be enrolled.</p></form>
          <h2 style="margin-top:34px">All Enrollments <small class="muted">${enr.length}</small></h2>` +
          (enr.length ? table(["Student", "Course", "Since", "Status", ""], enr.map((e) => `<tr><td>${person(by[e.student_id])}</td><td>${esc(course(e.course_id).name)}</td><td>${fmtDate(e.created_at)}</td>
            <td>${statusSelect("enrollments", e.course_id + "|" + e.student_id, e.status, ["active", "paused", "completed"])}</td>
            <td><button class="btn btn-outline btn-sm" data-unenroll="${esc(e.course_id + "|" + e.student_id)}">Remove</button></td></tr>`)) : empty("No enrollments yet", "Enroll students above."));
        bindStatus(el);
        $("#enroll-form").addEventListener("submit", async (e) => {
          e.preventDefault(); const f = e.target, msg = $(".form-msg", f);
          if (!f.checkValidity()) return f.reportValidity();
          await busy($("button", f), async () => {
            const { error } = await sb.from("enrollments").insert({ student_id: f.student.value, course_id: f.course.value });
            if (error) return note(msg, /duplicate/.test(error.message) ? "This student is already enrolled in that course." : friendly(error), true);
            ctx.refresh();
          });
        });
        $$("[data-unenroll]", el).forEach((b) => b.addEventListener("click", async () => {
          if (!confirm("Remove this student from the course? Their marks and attendance are kept.")) return;
          const [c, s] = b.dataset.unenroll.split("|");
          const { error } = await sb.from("enrollments").delete().eq("course_id", c).eq("student_id", s);
          if (error) return alert(friendly(error));
          ctx.refresh();
        }));
      } },
      { id: "teachers", label: "Teacher Assignments", render: async (el) => {
        const [users, ct] = await Promise.all([allProfiles(), sb.from("course_teachers").select("*").then(must)]);
        const by = Object.fromEntries(users.map((u) => [u.id, u]));
        const teachers = users.filter((u) => u.role !== "student");
        el.innerHTML = `<h2>Assign a Teacher to a Course</h2>
          <form class="card form-card" id="assign-form" style="max-width:none"><div class="form-grid">
            <div><label>Teacher</label><select name="teacher" required><option value="">Select a teacher</option>${teachers.map((t) => `<option value="${esc(t.id)}">${esc(t.full_name || t.email)} (${esc(t.role)})</option>`).join("")}</select></div>
            <div><label>Course</label><select name="course" required><option value="">Select a course</option>${courseOptions()}</select></div></div>
            <button class="btn btn-primary" type="submit" style="margin-top:14px">Assign</button><div class="form-msg"></div>
            ${teachers.length ? "" : `<p class="muted" style="margin:10px 0 0;font-size:.85rem">No teachers yet. Teachers request an account on the Teacher Login page, then you approve them under Users & Approvals.</p>`}</form>
          <h2 style="margin-top:34px">Current Assignments</h2>` +
          (ct.length ? table(["Course", "Teacher", ""], ct.sort((a, b) => course(a.course_id).name.localeCompare(course(b.course_id).name)).map((t) => `<tr><td>${esc(course(t.course_id).name)}</td><td>${person(by[t.teacher_id])}</td>
            <td><button class="btn btn-outline btn-sm" data-unassign="${esc(t.course_id + "|" + t.teacher_id)}">Remove</button></td></tr>`)) : empty("No assignments yet", "Assign teachers above."));
        $("#assign-form").addEventListener("submit", async (e) => {
          e.preventDefault(); const f = e.target, msg = $(".form-msg", f);
          if (!f.checkValidity()) return f.reportValidity();
          await busy($("button", f), async () => {
            const { error } = await sb.from("course_teachers").insert({ teacher_id: f.teacher.value, course_id: f.course.value });
            if (error) return note(msg, /duplicate/.test(error.message) ? "This teacher is already assigned to that course." : friendly(error), true);
            ctx.refresh();
          });
        });
        $$("[data-unassign]", el).forEach((b) => b.addEventListener("click", async () => {
          if (!confirm("Remove this teacher from the course?")) return;
          const [c, t] = b.dataset.unassign.split("|");
          const { error } = await sb.from("course_teachers").delete().eq("course_id", c).eq("teacher_id", t);
          if (error) return alert(friendly(error));
          ctx.refresh();
        }));
      } },
      { id: "registrations", label: "Registrations", render: async (el) => {
        const [rows, users] = await Promise.all([sb.from("registrations").select("*").order("created_at", { ascending: false }).limit(500).then(must), allProfiles()]);
        const byEmail = Object.fromEntries(users.map((u) => [String(u.email).toLowerCase(), u]));
        el.innerHTML = `<h2>Website Registrations <small class="muted">${rows.length}</small></h2>` + (rows.length ? table(["Date", "Student", "Contact", "Course", "Status", ""], rows.map((r) => {
          const acct = byEmail[String(r.email).toLowerCase()];
          const isCourse = COURSES.some((c) => c.id === r.course_id);
          return `<tr><td>${fmtDate(r.created_at)}</td><td>${esc(r.student_name)}${r.parent_name ? `<br><small class="muted">Parent: ${esc(r.parent_name)}</small>` : ""}<br><small class="muted">${esc(r.class_level)}</small></td>
            <td><a href="mailto:${esc(r.email)}">${esc(r.email)}</a><br>${esc(r.phone)}</td><td>${esc(r.course_name || r.course_id)}${r.notes ? `<br><small class="muted">${esc(r.notes)}</small>` : ""}</td>
            <td>${statusSelect("registrations", r.id, r.status, ["new", "contacted", "enrolled", "declined"])}</td>
            <td>${acct && isCourse && acct.role === "student" ? `<button class="btn btn-primary btn-sm" data-enroll="${esc(acct.id)}|${esc(r.course_id)}|${r.id}">Enroll</button>` : `<small class="muted">${acct ? "" : "No account yet"}</small>`}</td></tr>`;
        })) : empty("No registrations yet", "Registrations from the website form appear here."));
        bindStatus(el);
        $$("[data-enroll]", el).forEach((b) => b.addEventListener("click", async () => {
          const [s, c, id] = b.dataset.enroll.split("|");
          const { error } = await sb.from("enrollments").insert({ student_id: s, course_id: c });
          if (error && !/duplicate/.test(error.message)) return alert(friendly(error));
          await sb.from("registrations").update({ status: "enrolled" }).eq("id", id);
          ctx.refresh();
        }));
      } },
      { id: "messages", label: "Messages", render: async (el) => {
        const rows = must(await sb.from("contact_messages").select("*").order("created_at", { ascending: false }).limit(500));
        el.innerHTML = `<h2>Contact Messages <small class="muted">${rows.length}</small></h2>` + (rows.length ? rows.map((m) => `<article class="card announcement">
          <div class="btn-row" style="justify-content:space-between"><h3>${esc(m.subject || "Message")}</h3>${statusSelect("contact_messages", m.id, m.status, ["new", "replied", "closed"])}</div>
          <p>${esc(m.message)}</p><small class="muted">${esc(m.name)} · <a href="mailto:${esc(m.email)}">${esc(m.email)}</a>${m.phone ? " · " + esc(m.phone) : ""} · ${fmtDate(m.created_at)}</small></article>`).join("") : empty("No messages yet", "Messages from the contact form appear here."));
        bindStatus(el);
      } },
      profileTab(ctx)
    ];
  }

  /* ================= Boot ================= */
  const root = $("[data-portal]");
  if (!root) return;
  ({ login: initLogin, reset: initReset }[root.dataset.portal] || initPortal)(root);
})();
