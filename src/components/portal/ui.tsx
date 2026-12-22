"use client";

import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import type { ResourceKind } from "@/lib/types";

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
