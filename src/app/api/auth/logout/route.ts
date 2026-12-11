import { NextResponse } from "next/server";
import { getSession } from "@/lib/session";
import { recordAuditLog } from "@/lib/audit";
import { handleApiError } from "@/lib/apiHelpers";

export async function POST() {
  try {
    const session = await getSession();
    const adminId = session.adminId ?? null;
    await session.destroy();
    if (adminId) {
      await recordAuditLog({ adminId, action: "LOGOUT", entityType: "Admin", entityId: adminId });
    }
    return NextResponse.json({ ok: true });
  } catch (error) {
    return handleApiError(error);
  }
}
