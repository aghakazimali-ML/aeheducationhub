import { TeacherShell } from "@/components/portal/teacher";
import { PortalGate } from "../_lib/gate";

export default function Layout({ children }: LayoutProps<"/portal/teacher">) {
  return <PortalGate kind="teacher"><TeacherShell>{children}</TeacherShell></PortalGate>;
}
