import { AdminShell } from "@/components/portal/admin";
import { PortalGate } from "../_lib/gate";

export default function Layout({ children }: LayoutProps<"/portal/admin">) {
  return <PortalGate kind="admin"><AdminShell>{children}</AdminShell></PortalGate>;
}
