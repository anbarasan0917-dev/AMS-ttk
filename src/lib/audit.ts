import { prisma } from "@/lib/prisma";

export async function recordAuditLog(params: {
  adminId: string | null;
  action: string;
  entityType: string;
  entityId?: string | null;
  details?: string | null;
}): Promise<void> {
  await prisma.auditLog.create({
    data: {
      adminId: params.adminId,
      action: params.action,
      entityType: params.entityType,
      entityId: params.entityId ?? null,
      details: params.details ?? null,
    },
  });
}
