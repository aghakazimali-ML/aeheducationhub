"use client";

import { usePathname } from "next/navigation";
import { useEffect, useState, useSyncExternalStore } from "react";

// Dark mode is for the portal only, so the public website keeps the academy's own design.
const KEY = "aeh-theme";
type Choice = "light" | "dark";

const saved = (): Choice | null => { try { return localStorage.getItem(KEY) as Choice | null; } catch { return null; } };
const prefersDark = () => typeof matchMedia !== "undefined" && matchMedia("(prefers-color-scheme: dark)").matches;
const wanted = (path: string) => path.startsWith("/portal") && (saved() ?? (prefersDark() ? "dark" : "light")) === "dark";
const apply = (dark: boolean) => { if (dark) document.documentElement.dataset.theme = "dark"; else delete document.documentElement.dataset.theme; };

/** Runs before the page paints, so the portal doesn't flash light first. Keep in step with `wanted`. */
export const THEME_SCRIPT = `try{var t=localStorage.getItem("${KEY}");if(location.pathname.indexOf("/portal")===0&&(t?t==="dark":matchMedia("(prefers-color-scheme: dark)").matches))document.documentElement.dataset.theme="dark"}catch(e){}`;

/** Keeps the theme right while moving between the portal and the public site. */
export function ThemeSync() {
  const path = usePathname();
  useEffect(() => { apply(wanted(path)); }, [path]);
  return null;
}

const subscribe = (cb: () => void) => {
  const mo = new MutationObserver(cb);
  mo.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
  return () => mo.disconnect();
};

export function ThemeToggle() {
  const dark = useSyncExternalStore(subscribe, () => document.documentElement.dataset.theme === "dark", () => false);
  const toggle = () => {
    const next: Choice = dark ? "light" : "dark";
    try { localStorage.setItem(KEY, next); } catch { /* private mode: still switch for this visit */ }
    apply(next === "dark");
  };
  return (
    <button className="btn btn-outline btn-sm theme-toggle" type="button" onClick={toggle} aria-pressed={dark} title={dark ? "Switch to light mode" : "Switch to dark mode"}>
      {dark
        ? <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><circle cx="12" cy="12" r="4.5" /><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" /></svg>
        : <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M20 14.5A8.5 8.5 0 1 1 9.5 4a7 7 0 0 0 10.5 10.5Z" /></svg>}
      <span>{dark ? "Light" : "Dark"}</span>
    </button>
  );
}

type PromptEvent = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: string }> };

/** "Install app" on Android and desktop Chrome or Edge; on iPhone, how to add it to the home screen. */
export function InstallApp() {
  const [prompt, setPrompt] = useState<PromptEvent | null>(null);
  const [ios, setIos] = useState(false);
  const [help, setHelp] = useState(false);
  useEffect(() => {
    const standalone = matchMedia("(display-mode: standalone)").matches || (navigator as { standalone?: boolean }).standalone;
    if (standalone) return;
    const onPrompt = (e: Event) => { e.preventDefault(); setPrompt(e as PromptEvent); };
    const onInstalled = () => setPrompt(null);
    window.addEventListener("beforeinstallprompt", onPrompt);
    window.addEventListener("appinstalled", onInstalled);
    // iPhone and iPad Safari have no install prompt.
    const t = setTimeout(() => setIos(/iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1)), 0);
    return () => { clearTimeout(t); window.removeEventListener("beforeinstallprompt", onPrompt); window.removeEventListener("appinstalled", onInstalled); };
  }, []);
  if (!prompt && !ios) return null;
  const install = async () => {
    if (!prompt) return setHelp((h) => !h);
    await prompt.prompt();
    await prompt.userChoice;
    setPrompt(null);
  };
  return (
    <span className="install-wrap">
      <button className="btn btn-outline btn-sm" type="button" onClick={install}>
        <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 3v12M7 10l5 5 5-5M5 21h14" /></svg>
        <span>Install app</span>
      </button>
      {help && <span className="install-help" role="status">Tap the <b>Share</b> button in Safari, then <b>Add to Home Screen</b>.</span>}
    </span>
  );
}
