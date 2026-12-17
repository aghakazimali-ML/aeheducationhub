"use client";

import { supabaseBrowser } from "@/lib/supabase/client";
import type { Resource } from "@/lib/types";
import { fmtDate, friendly, KINDS } from "./ui";

export const BUCKET = "course-files";

async function openFile(path: string) {
  const { data, error } = await supabaseBrowser().storage.from(BUCKET).createSignedUrl(path, 3600);
  if (error) return alert(friendly(error));
  window.open(data.signedUrl, "_blank", "noopener");
}

export function ResourceItem({ r, onDelete }: { r: Resource; onDelete?: (r: Resource) => void }) {
  const label = r.kind === "lecture" ? "Watch" : r.file_path ? "Open file" : "Open link";
  return (
    <li className="resource">
      <div>
        <span className="badge">{KINDS[r.kind]}</span>
        <b>{r.title}</b>
        {r.description && <p>{r.description}</p>}
        <small className="muted">Added {fmtDate(r.created_at)}</small>
      </div>
      <div className="btn-row">
        {r.file_path
          ? <button className="btn btn-primary btn-sm" onClick={() => openFile(r.file_path!)}>{label}</button>
          : <a className="btn btn-primary btn-sm" href={r.url ?? "#"} target="_blank" rel="noopener noreferrer">{label}</a>}
        {onDelete && <button className="btn btn-outline btn-sm" onClick={() => onDelete(r)}>Delete</button>}
      </div>
    </li>
  );
}
