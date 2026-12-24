"use client";

import { useMemo, useState, type FormEvent } from "react";
import { courseName } from "@/lib/courses";
import { waLink } from "@/lib/live";
import { supabaseBrowser } from "@/lib/supabase/client";
import type { Fee, Profile } from "@/lib/types";
import { FEE_PAYMENT, SITE } from "@/content/site";
import { DataTable, Empty, fmtDate, friendly, Loaded, Msg, must, Phone, useAsync, useBusy, WaIcon, type Note } from "./ui";

const sb = () => supabaseBrowser();

export const rupees = (n: number) => `Rs ${n.toLocaleString("en-PK")}`;
export const monthLabel = (m: string) => new Date(m + "T00:00:00Z").toLocaleDateString("en-GB", { month: "long", year: "numeric", timeZone: "UTC" });
/** The first day of the current month in Pakistan time, as YYYY-MM-01. */
export const thisMonth = () => new Date(Date.now() + 5 * 3600_000).toISOString().slice(0, 8) + "01";
const pkToday = () => new Date(Date.now() + 5 * 3600_000).toISOString().slice(0, 10);

const METHODS = { cash: "Cash", jazzcash: "JazzCash", easypaisa: "Easypaisa", bank: "Bank transfer", other: "Other" } as const;
const STATUS: Record<Fee["status"], [string, string]> = { due: ["Due", "low"], paid: ["Paid", "good"], waived: ["Waived", "ok"] };
export const FeeStatus = ({ f }: { f: Fee }) => <span className={`pill ${STATUS[f.status][1]}`}>{STATUS[f.status][0]}</span>;

type Person = Pick<Profile, "id" | "full_name" | "email" | "phone">;

// ---------------------------------------------------------------- Admin

export function AdminFees() {
  const [month, setMonth] = useState(thisMonth());
  const [filter, setFilter] = useState<"all" | "due" | "paid">("all");
  const [search, setSearch] = useState("");
  const [tick, setTick] = useState(0);
  const reload = () => setTick((t) => t + 1);
  const q = useAsync(async () => {
    const fees = must(await sb().from("fees").select("*").eq("month", month).order("created_at")) as Fee[];
    const ids = [...new Set(fees.map((f) => f.student_id))];
    const [people, links] = ids.length ? await Promise.all([
      sb().from("profiles").select("id, full_name, email, phone").in("id", ids).then(must) as Promise<Person[]>,
      sb().from("parent_links").select("parent_id, student_id").in("student_id", ids).then(must) as Promise<{ parent_id: string; student_id: string }[]>,
    ]) : [[], []];
    const parents = links.length
      ? must(await sb().from("profiles").select("id, full_name, email, phone").in("id", [...new Set(links.map((l) => l.parent_id))])) as Person[]
      : [];
    const parentOf = Object.fromEntries(links.map((l) => [l.student_id, parents.find((p) => p.id === l.parent_id)]));
    return { fees, people: Object.fromEntries(people.map((p) => [p.id, p])), parentOf };
  }, [month, tick]);

  return (
    <>
      <h2>Fees</h2>
      <p className="muted">Set each course&apos;s monthly fee, create the month&apos;s fees for every enrolled student in one click, then mark them paid as payments come in. Students and their parents see their own fees in the portal.</p>
      <div className="card portal-toolbar">
        <label htmlFor="fee-month">Month</label>
        <input id="fee-month" type="month" value={month.slice(0, 7)} style={{ width: "auto" }} onChange={(e) => e.target.value && setMonth(e.target.value + "-01")} />
        <GenerateFees month={month} onDone={reload} />
      </div>
      <Loaded q={q}>
        {(d) => {
          const total = d.fees.reduce((n, f) => n + (f.status === "waived" ? 0 : f.amount), 0);
          const paid = d.fees.filter((f) => f.status === "paid").reduce((n, f) => n + f.amount, 0);
          const due = d.fees.filter((f) => f.status === "due");
          const needle = search.toLowerCase();
          const rows = d.fees.filter((f) => (filter === "all" || f.status === filter || (filter === "paid" && f.status === "waived"))
            && (!needle || `${d.people[f.student_id]?.full_name} ${d.people[f.student_id]?.email} ${courseName(f.course_id)}`.toLowerCase().includes(needle)));
          return (
            <>
              <div className="grid grid-4 dash-stats fee-stats">
                <div className="card stat-card"><small>Expected</small><strong>{rupees(total)}</strong><span className="muted">{d.fees.length} fees in {monthLabel(month)}</span></div>
                <div className="card stat-card"><small>Collected</small><strong>{rupees(paid)}</strong><span className="muted">{total ? Math.round((paid / total) * 100) : 0}% of expected</span></div>
                <div className="card stat-card alert"><small>Outstanding</small><strong>{rupees(total - paid)}</strong><span className="muted">{due.length} unpaid</span></div>
                <div className="card stat-card"><small>Export</small><strong style={{ fontSize: "1rem", marginTop: 8 }}>
                  <button className="btn btn-outline btn-sm" type="button" disabled={!d.fees.length} onClick={() => downloadCsv(d.fees, d.people, month)}>Download CSV</button>
                </strong></div>
              </div>
              <div className="btn-row" style={{ marginBottom: 14, alignItems: "center" }}>
                {(["all", "due", "paid"] as const).map((k) => (
                  <button key={k} type="button" className={`btn btn-sm ${filter === k ? "btn-primary" : "btn-outline"}`} onClick={() => setFilter(k)}>
                    {k === "all" ? "All" : k === "due" ? `Unpaid (${due.length})` : "Paid"}
                  </button>
                ))}
                <input type="search" placeholder="Search student or course" value={search} onChange={(e) => setSearch(e.target.value)} aria-label="Search fees" style={{ maxWidth: 280 }} />
              </div>
              {rows.length ? (
                <DataTable heads={["Student", "Course", "Amount", "Status", "Remind", ""]}>
                  {rows.map((f) => <FeeRow key={f.id} f={f} p={d.people[f.student_id]} parent={d.parentOf[f.student_id]} onChange={reload} />)}
                </DataTable>
              ) : d.fees.length
                ? <p className="muted">No fees match.</p>
                : <Empty title={`No fees for ${monthLabel(month)} yet`}>Set the monthly fee for your courses below, then press &quot;Create this month&apos;s fees&quot;. You can also add a single fee.</Empty>}
              <AddFee month={month} onDone={reload} />
              <CourseFees />
            </>
          );
        }}
      </Loaded>
    </>
  );
}

function reminderText(f: Fee, p?: Person, parent?: Person) {
  const who = parent ? `${p?.full_name ?? "your child"}'s` : "your";
  return `Assalam o Alaikum${parent?.full_name ? ` ${parent.full_name.split(" ")[0]}` : p?.full_name ? ` ${p.full_name.split(" ")[0]}` : ""}, a gentle reminder from AEH Education Hub: ${who} fee of ${rupees(f.amount)} for ${courseName(f.course_id)} (${monthLabel(f.month)}) is due.\n${FEE_PAYMENT.note}${FEE_PAYMENT.accounts.map((a) => `\n${a.label}: ${a.value}`).join("")}\nThank you!`;
}

function FeeRow({ f, p, parent, onChange }: { f: Fee; p?: Person; parent?: Person; onChange: () => void }) {
  const [paying, setPaying] = useState(false);
  const [note, setNote] = useState<Note>(null);
  const [busy, run] = useBusy();
  const update = (patch: Partial<Fee>) => run(async () => {
    const { error } = await sb().from("fees").update({ ...patch, updated_at: new Date().toISOString() }).eq("id", f.id);
    if (error) return setNote({ text: friendly(error), error: true });
    setPaying(false); onChange();
  });
  const markPaid = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const d = new FormData(e.currentTarget);
    update({ status: "paid", paid_on: String(d.get("paid_on")) || pkToday(), method: String(d.get("method")) as Fee["method"], reference: String(d.get("reference")).trim() || null });
  };
  const remove = () => { if (confirm(`Delete this fee for ${p?.full_name ?? "this student"}?`)) run(async () => { await sb().from("fees").delete().eq("id", f.id); onChange(); }); };
  const remindTo = parent?.phone ? parent : p;
  return (
    <>
      <tr>
        <td>{p?.full_name ?? "Student"}<br /><small className="muted">{p?.email}</small>{parent && <><br /><small className="muted">Parent: {parent.full_name}</small></>}</td>
        <td>{courseName(f.course_id)}</td>
        <td>{rupees(f.amount)}</td>
        <td>
          <FeeStatus f={f} />
          {f.status === "paid" && <><br /><small className="muted">{f.paid_on && fmtDate(f.paid_on)}{f.method && ` · ${METHODS[f.method]}`}{f.reference && ` · ${f.reference}`}</small></>}
        </td>
        <td>{f.status === "due" && remindTo?.phone
          ? <Phone phone={remindTo.phone} name={remindTo.full_name} text={reminderText(f, p, parent?.phone ? parent : undefined)} />
          : <span className="muted">—</span>}</td>
        <td>
          <div className="btn-row" style={{ flexWrap: "nowrap" }}>
            {f.status === "due" && <button className="btn btn-primary btn-sm" type="button" disabled={busy} onClick={() => setPaying(!paying)}>Mark paid</button>}
            {f.status === "due" && <button className="btn btn-soft btn-sm" type="button" disabled={busy} onClick={() => update({ status: "waived" })} title="No fee this month (scholarship, discount, leave)">Waive</button>}
            {f.status !== "due" && <button className="btn btn-outline btn-sm" type="button" disabled={busy} onClick={() => update({ status: "due", paid_on: null, method: null, reference: null })}>Undo</button>}
            <button className="btn btn-soft btn-sm" type="button" disabled={busy} onClick={remove} aria-label="Delete fee" title="Delete">✕</button>
          </div>
        </td>
      </tr>
      {(paying || note) && (
        <tr className="fee-pay-row">
          <td colSpan={6}>
            {paying && (
              <form className="fee-pay" onSubmit={markPaid}>
                <label>Paid on<input name="paid_on" type="date" defaultValue={pkToday()} max={pkToday()} /></label>
                <label>Method<select name="method" defaultValue="jazzcash">{Object.entries(METHODS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></label>
                <label>Reference (optional)<input name="reference" maxLength={120} placeholder="Transaction ID" /></label>
                <button className="btn btn-primary btn-sm" type="submit" disabled={busy}>Save payment</button>
                <button className="btn btn-soft btn-sm" type="button" onClick={() => setPaying(false)}>Cancel</button>
              </form>
            )}
            <Msg note={note} />
          </td>
        </tr>
      )}
    </>
  );
}

function GenerateFees({ month, onDone }: { month: string; onDone: () => void }) {
  const [note, setNote] = useState<Note>(null);
  const [busy, run] = useBusy();
  const go = () => run(async () => {
    const { data, error } = await sb().rpc("generate_monthly_fees", { m: month });
    if (error) return setNote({ text: friendly(error), error: true });
    setNote({ text: data ? `Created ${data} fee${data === 1 ? "" : "s"} for ${monthLabel(month)}.` : `Nothing new to create: every enrolled student in a course with a fee already has a ${monthLabel(month)} fee.` });
    onDone();
  });
  return (
    <>
      <button className="btn btn-primary btn-sm" type="button" disabled={busy} onClick={go}>{busy ? "Creating…" : `Create ${monthLabel(month)} fees`}</button>
      {note && <span className={`muted${note.error ? " error-text" : ""}`} style={{ fontSize: ".85rem" }}>{note.text}</span>}
    </>
  );
}

function AddFee({ month, onDone }: { month: string; onDone: () => void }) {
  const [open, setOpen] = useState(false);
  const q = useAsync(async () => {
    if (!open) return { enr: [], people: {} as Record<string, Person> };
    const enr = must(await sb().from("enrollments").select("student_id, course_id").eq("status", "active")) as { student_id: string; course_id: string }[];
    const people = enr.length ? must(await sb().from("profiles").select("id, full_name, email, phone").in("id", [...new Set(enr.map((e) => e.student_id))])) as Person[] : [];
    return { enr, people: Object.fromEntries(people.map((p) => [p.id, p])) };
  }, [open]);
  const [note, setNote] = useState<Note>(null);
  const [busy, run] = useBusy();
  const add = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = e.currentTarget, d = new FormData(form);
    const [student_id, course_id] = String(d.get("who")).split("|");
    const amount = Math.round(Number(d.get("amount")));
    if (!student_id || !(amount >= 0)) return setNote({ text: "Choose the student and enter the amount.", error: true });
    run(async () => {
      const { error } = await sb().from("fees").insert({ student_id, course_id, month, amount, note: String(d.get("note")).trim() || null });
      if (error) return setNote({ text: /duplicate|unique/i.test(error.message) ? "This student already has a fee for this course and month." : friendly(error), error: true });
      form.reset(); setNote({ text: "Fee added." }); onDone();
    });
  };
  if (!open) return <button className="btn btn-outline btn-sm" type="button" style={{ marginTop: 18 }} onClick={() => setOpen(true)}>+ Add a single fee</button>;
  return (
    <form className="card form-card" style={{ maxWidth: "none", marginTop: 22 }} onSubmit={add}>
      <h3>Add a fee for {monthLabel(month)}</h3>
      <Loaded q={q}>
        {(d) => (
          <div className="form-grid">
            <div>
              <label htmlFor="af-who">Student and course</label>
              <select id="af-who" name="who" required defaultValue="">
                <option value="" disabled>Choose</option>
                {d.enr.map((e) => <option key={e.student_id + e.course_id} value={`${e.student_id}|${e.course_id}`}>{d.people[e.student_id]?.full_name ?? "Student"} · {courseName(e.course_id)}</option>)}
              </select>
            </div>
            <div><label htmlFor="af-amount">Amount (Rs)</label><input id="af-amount" name="amount" type="number" min={0} max={10000000} step={1} required /></div>
            <div><label htmlFor="af-note">Note (optional)</label><input id="af-note" name="note" maxLength={300} placeholder="e.g. Admission fee, 50% scholarship" /></div>
          </div>
        )}
      </Loaded>
      <div className="btn-row" style={{ marginTop: 14 }}>
        <button className="btn btn-primary" type="submit" disabled={busy}>Add fee</button>
        <button className="btn btn-soft" type="button" onClick={() => setOpen(false)}>Close</button>
      </div>
      <Msg note={note} />
    </form>
  );
}

/** The monthly fee for each course that has students. */
function CourseFees() {
  const q = useAsync(async () => {
    const [enr, fees] = await Promise.all([
      sb().from("enrollments").select("course_id").eq("status", "active").then(must) as Promise<{ course_id: string }[]>,
      sb().from("course_fees").select("course_id, monthly_fee").then(must) as Promise<{ course_id: string; monthly_fee: number }[]>,
    ]);
    const counts: Record<string, number> = {};
    enr.forEach((e) => { counts[e.course_id] = (counts[e.course_id] ?? 0) + 1; });
    const ids = [...new Set([...Object.keys(counts), ...fees.map((f) => f.course_id)])].sort((a, b) => courseName(a).localeCompare(courseName(b)));
    return { ids, counts, fee: Object.fromEntries(fees.map((f) => [f.course_id, f.monthly_fee])) };
  }, []);
  const [note, setNote] = useState<Note>(null);
  const [busy, run] = useBusy();
  const save = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const d = new FormData(e.currentTarget);
    const rows = [...d.entries()].filter(([, v]) => String(v).trim() !== "")
      .map(([k, v]) => ({ course_id: k, monthly_fee: Math.max(0, Math.round(Number(v))), updated_at: new Date().toISOString() }));
    run(async () => {
      const { error } = await sb().from("course_fees").upsert(rows);
      if (error) return setNote({ text: friendly(error), error: true });
      setNote({ text: "Monthly fees saved. They apply to fees you create from now on." }); q.reload();
    });
  };
  return (
    <>
      <h2 style={{ marginTop: 34 }}>Monthly fee per course</h2>
      <Loaded q={q}>
        {(d) => d.ids.length ? (
          <form onSubmit={save}>
            <DataTable heads={["Course", "Active students", "Monthly fee (Rs)"]}>
              {d.ids.map((id) => (
                <tr key={id}>
                  <td>{courseName(id)}</td>
                  <td>{d.counts[id] ?? 0}</td>
                  <td><input name={id} type="number" min={0} max={10000000} step={1} defaultValue={d.fee[id] ?? ""} placeholder="Not set" style={{ maxWidth: 160 }} aria-label={`Monthly fee for ${courseName(id)}`} /></td>
                </tr>
              ))}
            </DataTable>
            <button className="btn btn-primary" type="submit" style={{ marginTop: 14 }} disabled={busy}>Save fees</button>
            <Msg note={note} />
          </form>
        ) : <p className="muted">Courses appear here once students are enrolled.</p>}
      </Loaded>
    </>
  );
}

function downloadCsv(fees: Fee[], people: Record<string, Person>, month: string) {
  const cell = (v: unknown) => `"${String(v ?? "").replace(/"/g, '""')}"`;
  const lines = [["Student", "Email", "Phone", "Course", "Month", "Amount (Rs)", "Status", "Paid on", "Method", "Reference", "Note"].map(cell).join(",")];
  for (const f of fees) {
    const p = people[f.student_id];
    lines.push([p?.full_name, p?.email, p?.phone, courseName(f.course_id), monthLabel(f.month), f.amount, f.status, f.paid_on, f.method && METHODS[f.method], f.reference, f.note].map(cell).join(","));
  }
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob(["\ufeff" + lines.join("\r\n")], { type: "text/csv;charset=utf-8" }));
  a.download = `aeh-fees-${month.slice(0, 7)}.csv`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

// ---------------------------------------------------------------- Parents (admin)

export function AdminParents() {
  const q = useAsync(async () => {
    const [parents, links, students] = await Promise.all([
      sb().from("profiles").select("id, full_name, email, phone").eq("role", "parent").order("full_name").then(must) as Promise<Person[]>,
      sb().from("parent_links").select("parent_id, student_id").then(must) as Promise<{ parent_id: string; student_id: string }[]>,
      sb().from("profiles").select("id, full_name, email, phone").eq("role", "student").order("full_name").then(must) as Promise<Person[]>,
    ]);
    return { parents, links, students };
  }, []);
  const [note, setNote] = useState<Note>(null);
  const [busy, run] = useBusy();
  const link = (parent_id: string, student_id: string) => run(async () => {
    const { error } = await sb().from("parent_links").insert({ parent_id, student_id });
    if (error) return setNote({ text: /duplicate/i.test(error.message) ? "Already linked." : friendly(error), error: true });
    setNote(null); q.reload();
  });
  const unlink = (parent_id: string, student_id: string) => run(async () => {
    const { error } = await sb().from("parent_links").delete().eq("parent_id", parent_id).eq("student_id", student_id);
    if (error) return setNote({ text: friendly(error), error: true });
    q.reload();
  });
  return (
    <>
      <h2>Parents</h2>
      <p className="muted">Each parent sees only the children linked here. Create parent accounts under Create Account (choose &quot;Parent&quot;), or turn an existing account into a parent under Users &amp; Roles.</p>
      <Msg note={note} />
      <Loaded q={q}>
        {(d) => d.parents.length ? (
          <DataTable heads={["Parent", "Phone", "Children", "Link a child"]}>
            {d.parents.map((p) => {
              const mine = d.links.filter((l) => l.parent_id === p.id).map((l) => d.students.find((s) => s.id === l.student_id)).filter(Boolean) as Person[];
              return (
                <tr key={p.id}>
                  <td>{p.full_name || "(no name)"}<br /><small className="muted">{p.email}</small></td>
                  <td><Phone phone={p.phone} name={p.full_name} /></td>
                  <td>{mine.length ? mine.map((s) => (
                    <span className="chip" key={s.id}>{s.full_name || s.email}
                      <button type="button" aria-label={`Unlink ${s.full_name}`} disabled={busy} onClick={() => unlink(p.id, s.id)}>✕</button>
                    </span>
                  )) : <span className="muted">No child linked</span>}</td>
                  <td>
                    <select className="select-sm" value="" disabled={busy} aria-label={`Link a child to ${p.full_name}`} onChange={(e) => e.target.value && link(p.id, e.target.value)}>
                      <option value="">Add child…</option>
                      {d.students.filter((s) => !mine.some((m) => m.id === s.id)).map((s) => <option key={s.id} value={s.id}>{s.full_name || s.email}</option>)}
                    </select>
                  </td>
                </tr>
              );
            })}
          </DataTable>
        ) : <Empty title="No parent accounts yet">Create one under Create Account and choose &quot;Parent&quot;.</Empty>}
      </Loaded>
    </>
  );
}

// ---------------------------------------------------------------- Students and parents

/** A student's fees, newest first, with how to pay. Used by the student and parent portals. */
export function FeeList({ studentIds, names }: { studentIds: string[]; names?: Record<string, string> }) {
  const q = useAsync(async () => studentIds.length
    ? must(await sb().from("fees").select("*").in("student_id", studentIds).order("month", { ascending: false })) as Fee[]
    : [], [studentIds.join()]);
  return (
    <Loaded q={q}>
      {(fees) => {
        const due = fees.filter((f) => f.status === "due"), owed = due.reduce((n, f) => n + f.amount, 0);
        return (
          <>
            <div className={`card fee-summary${owed ? " owed" : ""}`}>
              <div>
                <span className="eyebrow">{owed ? "Fee due" : "All clear"}</span>
                <h3>{owed ? rupees(owed) : "No fees due"}</h3>
                <p className="muted">{owed ? `${due.length} unpaid fee${due.length === 1 ? "" : "s"}: ${[...new Set(due.map((f) => monthLabel(f.month)))].join(", ")}` : "Thank you! Every fee is paid."}</p>
              </div>
              {owed > 0 && <PayHelp amount={owed} names={names} due={due} />}
            </div>
            {fees.length ? (
              <DataTable heads={[...(names ? ["Student"] : []), "Month", "Course", "Amount", "Status", "Paid"]}>
                {fees.map((f) => (
                  <tr key={f.id}>
                    {names && <td>{names[f.student_id]}</td>}
                    <td>{monthLabel(f.month)}</td>
                    <td>{courseName(f.course_id)}{f.note && <><br /><small className="muted">{f.note}</small></>}</td>
                    <td>{rupees(f.amount)}</td>
                    <td><FeeStatus f={f} /></td>
                    <td>{f.status === "paid" ? <>{f.paid_on && fmtDate(f.paid_on)}{f.method && <><br /><small className="muted">{METHODS[f.method]}</small></>}</> : "—"}</td>
                  </tr>
                ))}
              </DataTable>
            ) : <Empty title="No fees yet">Monthly fees appear here once AEH Education Hub adds them.</Empty>}
          </>
        );
      }}
    </Loaded>
  );
}

function PayHelp({ amount, due, names }: { amount: number; due: Fee[]; names?: Record<string, string> }) {
  const text = useMemo(() => `Assalam o Alaikum AEH Education Hub, I have paid ${rupees(amount)} for ${due.map((f) => `${names ? names[f.student_id] + " – " : ""}${courseName(f.course_id)} (${monthLabel(f.month)})`).join(", ")}. Here is my receipt:`, [amount, due, names]);
  return (
    <div className="pay-help">
      <p>{FEE_PAYMENT.note}</p>
      {FEE_PAYMENT.accounts.length > 0 && <ul className="info-list">{FEE_PAYMENT.accounts.map((a) => <li key={a.label}><span>{a.label}</span><span>{a.value}</span></li>)}</ul>}
      <a className="btn btn-wa btn-sm" href={waLink(text, SITE.phone)} target="_blank" rel="noopener noreferrer"><WaIcon /> Send receipt on WhatsApp</a>
    </div>
  );
}
