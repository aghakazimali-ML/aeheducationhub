import type { Metadata } from "next";
import { ResetPassword } from "@/components/portal/ResetPassword";

export const metadata: Metadata = { title: "Set a New Password" };

export default function Page() {
  return <ResetPassword />;
}
