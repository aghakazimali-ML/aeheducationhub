"use client";

import { createContext, useContext, useState, type ReactNode } from "react";
import type { Profile } from "@/lib/types";

const MeContext = createContext<{ me: Profile; setMe: (p: Profile) => void } | null>(null);

export function MeProvider({ me, children }: { me: Profile; children: ReactNode }) {
  const [state, setMe] = useState(me);
  return <MeContext.Provider value={{ me: state, setMe }}>{children}</MeContext.Provider>;
}

export function useMe() {
  const v = useContext(MeContext);
  if (!v) throw new Error("useMe must be used inside a portal");
  return v;
}
