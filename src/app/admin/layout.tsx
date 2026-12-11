import { getSession } from "@/lib/session";
import { getBackgroundSettings } from "@/lib/websiteSettings";
import { prisma } from "@/lib/prisma";
import { AdminShell } from "@/components/admin/AdminShell";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const session = await getSession();
  const background = await getBackgroundSettings();
  const admin = session.adminId
    ? await prisma.admin.findUnique({ where: { id: session.adminId } })
    : null;

  return (
    <AdminShell
      username={admin?.username ?? session.username ?? "Admin"}
      role={admin?.role ?? session.role ?? "ADMIN"}
      profileImage={admin?.profileImage ?? null}
      background={background}
    >
      {children}
    </AdminShell>
  );
}
