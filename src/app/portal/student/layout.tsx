import { StudentShell } from "@/components/portal/student";
import { PortalGate } from "../_lib/gate";

export default function Layout({ children }: LayoutProps<"/portal/student">) {
  return <PortalGate kind="student"><StudentShell>{children}</StudentShell></PortalGate>;
}
