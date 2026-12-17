"use client";

import { useSearchParams } from "next/navigation";
import { useMemo, useState } from "react";
import { CATEGORIES, type CategoryId, type Course } from "@/content/courses";
import { teacherById } from "@/content/people";
import { CourseCard } from "./cards";
import { Icon } from "./icons";

type Sort = "category" | "name" | "name-desc" | "teacher";
const uniq = <T,>(a: T[]) => [...new Set(a)];

/** Search, filter and sort a list of courses. `courses` is the pool for this page. */
export function CourseBrowser({ courses }: { courses: Course[] }) {
  const params = useSearchParams();
  // Remount when the URL's filters change (e.g. a category link on the same page) so the state resets.
  return <Browser key={params.toString()} courses={courses} params={params} />;
}

function Browser({ courses, params }: { courses: Course[]; params: URLSearchParams }) {
  const cats = CATEGORIES.filter((c) => courses.some((p) => p.category === c.id));
  const wanted = params.get("category") ?? params.get("cat");
  const initialCat = cats.some((c) => c.id === wanted) ? (wanted as CategoryId) : "";

  const [q, setQ] = useState(params.get("q") ?? "");
  const [cat, setCat] = useState<string>(initialCat);
  const [cls, setCls] = useState("");
  const [subject, setSubject] = useState("");
  const [teacher, setTeacher] = useState("");
  const [sort, setSort] = useState<Sort>("category");

  const classes = uniq(courses.map((c) => c.level));
  const subjects = uniq(courses.map((c) => c.subject)).sort();
  const teachers = uniq(courses.map((c) => c.teacher)).filter(Boolean).map(teacherById);

  const filtered = !!(q || cat || cls || subject || teacher);
  const clear = () => { setQ(""); setCat(""); setCls(""); setSubject(""); setTeacher(""); };

  const list = useMemo(() => {
    const needle = q.trim().toLowerCase();
    const out = courses.filter((c) =>
      (!cat || c.category === cat) && (!cls || c.level === cls) && (!subject || c.subject === subject) && (!teacher || c.teacher === teacher) &&
      (!needle || [c.name, c.subject, c.code, c.level, c.board, teacherById(c.teacher).name, CATEGORIES.find((x) => x.id === c.category)?.name]
        .join(" ").toLowerCase().includes(needle)));
    const by: Record<Exclude<Sort, "category">, (a: Course, b: Course) => number> = {
      name: (a, b) => a.name.localeCompare(b.name),
      "name-desc": (a, b) => b.name.localeCompare(a.name),
      teacher: (a, b) => teacherById(a.teacher).name.localeCompare(teacherById(b.teacher).name),
    };
    return sort === "category" ? out : [...out].sort(by[sort]);
  }, [courses, q, cat, cls, subject, teacher, sort]);

  return (
    <>
      <div className="filters">
        <div className="search search-field-wrap">
          <label htmlFor="search">Search courses</label>
          <div className="search-field"><Icon name="search" /><input id="search" type="search" autoComplete="off" placeholder="Search by name, subject, code or teacher…" value={q} onChange={(e) => setQ(e.target.value)} /></div>
        </div>
        {cats.length > 1 && (
          <div>
            <label htmlFor="f-cat">Category</label>
            <select id="f-cat" value={cat} onChange={(e) => setCat(e.target.value)}>
              <option value="">All categories</option>
              {cats.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </div>
        )}
        <div>
          <label htmlFor="f-class">Class</label>
          <select id="f-class" value={cls} onChange={(e) => setCls(e.target.value)}>
            <option value="">All classes</option>
            {classes.map((c) => <option key={c}>{c}</option>)}
          </select>
        </div>
        <div>
          <label htmlFor="f-subject">Subject</label>
          <select id="f-subject" value={subject} onChange={(e) => setSubject(e.target.value)}>
            <option value="">All subjects</option>
            {subjects.map((s) => <option key={s}>{s}</option>)}
          </select>
        </div>
        <div>
          <label htmlFor="f-teacher">Teacher</label>
          <select id="f-teacher" value={teacher} onChange={(e) => setTeacher(e.target.value)}>
            <option value="">All teachers</option>
            {teachers.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
          </select>
        </div>
      </div>
      <div className="result-count">
        <span>
          Showing {list.length} of {courses.length} courses
          {filtered && <button type="button" className="btn btn-soft btn-sm" style={{ marginLeft: 12 }} onClick={clear}>Clear filters</button>}
        </span>
        <span>
          <label htmlFor="f-sort" style={{ fontSize: ".85rem", marginRight: 6 }}>Sort by</label>
          <select id="f-sort" style={{ width: "auto", padding: "8px 12px" }} value={sort} onChange={(e) => setSort(e.target.value as Sort)}>
            <option value="category">Category</option>
            <option value="name">Name (A–Z)</option>
            <option value="name-desc">Name (Z–A)</option>
            <option value="teacher">Teacher</option>
          </select>
        </span>
      </div>
      {!list.length ? (
        <div className="empty"><h3>No courses found</h3><p>Try a different search or <button type="button" className="btn btn-soft btn-sm" onClick={clear}>clear the filters</button></p></div>
      ) : sort === "category" ? (
        cats.map((c) => {
          const items = list.filter((x) => x.category === c.id);
          return items.length ? (
            <section className="cat-group" key={c.id}>
              <h2>{c.name} <small>{items.length} course{items.length > 1 ? "s" : ""}</small></h2>
              <div className="grid grid-3">{items.map((x) => <CourseCard key={x.id} c={x} />)}</div>
            </section>
          ) : null;
        })
      ) : (
        <div className="grid grid-3">{list.map((x) => <CourseCard key={x.id} c={x} />)}</div>
      )}
    </>
  );
}
