import { cacheLife } from "next/cache";

// Cached for a day, so the footer year stays current without making pages dynamic.
export async function Year() {
  "use cache";
  cacheLife("days");
  return <>{new Date().getFullYear()}</>;
}
