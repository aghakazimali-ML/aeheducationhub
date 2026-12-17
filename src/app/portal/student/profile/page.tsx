import type { Metadata } from "next";
import { ProfilePage } from "@/components/portal/Profile";

export const metadata: Metadata = { title: "My Profile" };

export default function Page() {
  return <ProfilePage />;
}
