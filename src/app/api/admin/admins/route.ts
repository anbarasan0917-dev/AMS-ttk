import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { requireAdminSession } from "@/lib/session";
import { createAdminSchema } from "@/lib/validation";
import { handleApiError, KnownApiError } from "@/lib/apiHelpers";
import { recordAuditLog } from "@/lib/audit";

export async function GET() {
  try {
    await requireAdminSession();
    const admins = await prisma.admin.findMany({
      select: { id: true, username: true, role: true, createdAt: true, updatedAt: true },
      orderBy: [{ role: "asc" }, { username: "asc" }],
    });
    return NextResponse.json({ admins });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(request: NextRequest) {
  try {
    const session = await requireAdminSession();
    const me = await prisma.admin.findUnique({ where: { id: session.adminId! } });
    if (!me) {
      return NextResponse.json({ error: "Admin not found" }, { status: 404 });
    }

    const body = await request.json();
    const { username, password, role } = createAdminSchema.parse(body);

    if (role === "SUPER_ADMIN" && me.role !== "SUPER_ADMIN") {
      throw new KnownApiError("Only a super admin can create another super admin", 403);
    }

    const existing = await prisma.admin.findUnique({ where: { username } });
    if (existing) {
      throw new KnownApiError("An admin with this username already exists", 409);
    }

    const passwordHash = await bcrypt.hash(password, 12);
    const admin = await prisma.admin.create({
      data: { username, passwordHash, role: role ?? "ADMIN" },
      select: { id: true, username: true, role: true, createdAt: true, updatedAt: true },
    });

    await recordAuditLog({
      adminId: me.id,
      action: "CREATE",
      entityType: "Admin",
      entityId: admin.id,
      details: `Created admin "${admin.username}" with role ${admin.role}`,
    });

    return NextResponse.json({ admin }, { status: 201 });
  } catch (error) {
    return handleApiError(error);
  }
}
