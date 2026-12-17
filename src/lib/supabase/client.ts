import { createBrowserClient } from "@supabase/ssr";
import type { SupabaseClient } from "@supabase/supabase-js";
import { SUPABASE_KEY, SUPABASE_URL } from "./config";

let client: SupabaseClient | undefined;

/** The Supabase client for the browser, shared across the app. */
export function supabaseBrowser(): SupabaseClient {
  return (client ??= createBrowserClient(SUPABASE_URL, SUPABASE_KEY));
}
