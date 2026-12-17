"use client";

import { useEffect, useState } from "react";
import { supabaseBrowser } from "@/lib/supabase/client";

/** "N of M seats left", counted from registrations in the database. */
export function SeatsLeft({ id, seats }: { id: string; seats: number }) {
  const [taken, setTaken] = useState<number | null>(null);
  useEffect(() => {
    let live = true;
    supabaseBrowser().rpc("workshop_seats_taken", { ids: [id] }).then(({ data }) => {
      if (live) setTaken((data as { id: string; taken: number }[] | null)?.[0]?.taken ?? 0);
    });
    return () => { live = false; };
  }, [id]);
  if (taken === null) return <span>{seats} seats</span>;
  const left = Math.max(0, seats - taken);
  return <span>{left ? `${left} of ${seats} seats left` : "Fully booked"}</span>;
}
