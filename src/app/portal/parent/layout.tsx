import { ParentShell } from "@/components/portal/parent";
import { PortalGate } from "../_lib/gate";

export default function Layout({ children }: LayoutProps<"/portal/parent">) {
  return <PortalGate kind="parent"><ParentShell>{children}</ParentShell></PortalGate>;
}
