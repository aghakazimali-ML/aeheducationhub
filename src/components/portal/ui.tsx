"use client";

import { supabaseBrowser } from "@/lib/supabase/client";
import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import type { ResourceKind } from "@/lib/types";
import { waLink } from "@/lib/live";

export const KINDS: Record<ResourceKind, string> = { lecture: "Recorded lecture", notes: "Notes", assignment: "Assignment", past_paper: "Past paper", link: "Link" };

export const today = () => new Date().toISOString().slice(0, 10);
export const fmtDate = (d: string) =>
  new Date(d.length === 10 ? d + "T00:00:00" : d).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });

/** Turns Supabase errors into messages a student or teacher can act on. */
export function friendly(err: unknown): string {
  const m = err && typeof err === "object" && "message" in err ? String((err as { message: unknown }).message) : String(err);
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

/** Unwraps a Supabase response, throwing its error. */
export function must<T>({ data, error }: { data: T | null; error: unknown }): T {
  if (error) throw error;
  return data as T;
}

export type Note = { text: string; error?: boolean; link?: string } | null;

export function Msg({ note }: { note: Note }) {
  return <div className={`form-msg${note ? " show" : ""}${note?.error ? " error" : ""}`} role="status">{note?.text}</div>;
}

export function Empty({ title, children }: { title: string; children?: ReactNode }) {
  return <div className="empty-box"><h3>{title}</h3><p>{children}</p></div>;
}

export function DataTable({ heads, children }: { heads: string[]; children: ReactNode }) {
  return (
    <div className="table-wrap">
      <table className="data-table">
        <thead><tr>{heads.map((h, i) => <th key={i}>{h}</th>)}</tr></thead>
        <tbody>{children}</tbody>
      </table>
    </div>
  );
}

/** Loads data in the browser and loads it again when `deps` change or `reload` is called.
    While reloading, the previous data stays available so lists don't flash. */
export function useAsync<T>(load: () => Promise<T>, deps: unknown[]) {
  const [tick, setTick] = useState(0);
  const key = JSON.stringify(deps) + "#" + tick;
  const loadRef = useRef(load);
  useLayoutEffect(() => { loadRef.current = load; });
  const [state, setState] = useState<{ key?: string; data?: T; error?: string }>({});
  useEffect(() => {
    let live = true;
    loadRef.current().then(
      (data) => live && setState({ key, data }),
      (e) => { console.error(e); if (live) setState((s) => ({ ...s, key, error: friendly(e) })); },
    );
    return () => { live = false; };
  }, [key]);
  const loading = state.key !== key;
  return { data: state.data, error: loading ? undefined : state.error, loading, reload: () => setTick((t) => t + 1) };
}

/** Renders loading and error states, then `children` with the data. */
export function Loaded<T>({ q, children }: { q: { data?: T; error?: string; loading: boolean }; children: (data: T) => ReactNode }) {
  if (q.error) return <div className="form-msg show error">{q.error}</div>;
  if (q.data === undefined) return <p className="muted">Loading…</p>;
  return <>{children(q.data)}</>;
}

/** Runs an async handler while showing a "Please wait…" label on the button. */
export function useBusy() {
  const [busy, setBusy] = useState(false);
  const run = async (fn: () => Promise<unknown>) => {
    setBusy(true);
    try { await fn(); } finally { setBusy(false); }
  };
  return [busy, run] as const;
}

/** Plain text with any https:// links made clickable. */
export function Linkify({ text }: { text: string | null }) {
  return (text ?? "").split(/(https:\/\/[^\s]+)/g).map((part, i) =>
    i % 2 ? <a key={i} href={part} target="_blank" rel="noopener noreferrer">{part}</a> : part);
}

/** A phone number with a one-tap WhatsApp chat button. */
export function Phone({ phone, name, text }: { phone?: string | null; name?: string | null; text?: string }) {
  if (!phone) return <>—</>;
  const msg = text ?? `Assalam o Alaikum${name ? ` ${name.split(" ")[0]}` : ""}, this is AEH Education Hub.`;
  return (
    <span className="phone">
      <a href={`tel:${phone.replace(/[^\d+]/g, "")}`}>{phone}</a>
      <a className="wa-mini" href={waLink(msg, phone)} target="_blank" rel="noopener noreferrer" title="Chat on WhatsApp" aria-label={`WhatsApp ${name ?? phone}`}>
        <WaIcon />
      </a>
    </span>
  );
}

export const WaIcon = () => (
  <svg viewBox="0 0 24 24" width="15" height="15" aria-hidden="true" fill="currentColor">
    <path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2Zm0 18.2c-1.5 0-3-.4-4.3-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2Zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8-.2-.1-.4-.1-.6.1l-.8 1c-.1.2-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.2-.4.2-.4.7-1.3.1-.2 0-.3 0-.4l-.8-1.9c-.2-.5-.4-.4-.6-.4h-.5a1 1 0 0 0-.7.3 3 3 0 0 0-.9 2.2 5.2 5.2 0 0 0 1.1 2.8 11.9 11.9 0 0 0 4.6 4c1.7.7 2.4.8 3.2.7.5-.1 1.5-.6 1.8-1.2.2-.6.2-1.1.1-1.2l-.4-.3Z" />
  </svg>
);

/** Emails announcements that were just posted, through the announce-email Edge Function. Returns a short status line. */
export async function emailAnnouncements(ids: number[], opts: { parents?: boolean; teachers?: boolean } = {}) {
  const { data, error } = await supabaseBrowser().functions.invoke<{ emailed?: number; note?: string }>("announce-email", { body: { ids, ...opts } });
  if (error) {
    let msg = error.message;
    try { msg = (await (error as { context?: Response }).context?.json())?.error ?? msg; } catch { /* keep the generic message */ }
    return { text: msg, error: true };
  }
  return { text: data?.note ?? (data?.emailed ? `Emailed ${data.emailed} ${data.emailed === 1 ? "person" : "people"}.` : "No one to email yet."), error: false };
}

/** Checkboxes under an announcement form: email it to students, their parents and (admins) teachers. */
export function EmailChoices({ teachers }: { teachers?: boolean }) {
  return (
    <div className="email-choices">
      <label><input type="checkbox" name="email" defaultChecked /> Also email it to students</label>
      <label><input type="checkbox" name="parents" defaultChecked /> …and their parents</label>
      {teachers && <label><input type="checkbox" name="teachers" /> …and the course teachers</label>}
    </div>
  );
}
