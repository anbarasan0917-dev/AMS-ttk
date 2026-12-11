import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { requireAdminSession } from "@/lib/session";
import { updateAdminSchema } from "@/lib/validation";
import { handleApiError, KnownApiError } from "@/lib/apiHelpers";
import { recordAuditLog } from "@/lib/audit";

export async function PATCH(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const session = await requireAdminSession();
    const me = await prisma.admin.findUnique({ where: { id: session.adminId! } });
    if (!me) {
      return NextResponse.json({ error: "Admin not found" }, { status: 404 });
    }

    const target = await prisma.admin.findUnique({ where: { id } });
    if (!target) {
      return NextResponse.json({ error: "Admin not found" }, { status: 404 });
    }

    if (target.role === "SUPER_ADMIN" && me.role !== "SUPER_ADMIN") {
      throw new KnownApiError("Only a super admin can modify this account", 403);
    }

    const body = await request.json();
    const { username, password, role } = updateAdminSchema.parse(body);

    if (role && role !== target.role) {
      if (me.role !== "SUPER_ADMIN") {
        throw new KnownApiError("Only a super admin can change admin roles", 403);
      }
      if (target.id === me.id) {
        throw new KnownApiError("You cannot change your own role", 400);
      }
    }

    if (username && username !== target.username) {
      const existing = await prisma.admin.findUnique({ where: { username } });
      if (existing) {
        throw new KnownApiError("An admin with this username already exists", 409);
      }
    }

    const data: { username?: string; passwordHash?: string; role?: "SUPER_ADMIN" | "ADMIN" } = {};
    if (username) data.username = username;
    if (role) data.role = role;
    if (password) data.passwordHash = await bcrypt.hash(password, 12);

    const admin = await prisma.admin.update({
      where: { id },
      data,
      select: { id: true, username: true, role: true, createdAt: true, updatedAt: true },
    });

    const changes = [
      username ? `username -> ${username}` : null,
      role ? `role -> ${role}` : null,
      password ? "password changed" : null,
    ]
      .filter(Boolean)
      .join(", ");

    await recordAuditLog({
      adminId: me.id,
      action: "UPDATE",
      entityType: "Admin",
      entityId: admin.id,
      details: `Updated admin "${target.username}"${changes ? `: ${changes}` : ""}`,
    });

    return NextResponse.json({ admin });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function DELETE(_request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const session = await requireAdminSession();
    const me = await prisma.admin.findUnique({ where: { id: session.adminId! } });
    if (!me) {
      return NextResponse.json({ error: "Admin not found" }, { status: 404 });
    }

    const target = await prisma.admin.findUnique({ where: { id } });
    if (!target) {
      return NextResponse.json({ error: "Admin not found" }, { status: 404 });
    }

    if (target.id === me.id) {
      throw new KnownApiError("You cannot delete your own account", 400);
    }

    if (target.role === "SUPER_ADMIN" && me.role !== "SUPER_ADMIN") {
      throw new KnownApiError("Only a super admin can delete this account", 403);
    }

    const adminCount = await prisma.admin.count();
    if (adminCount <= 1) {
      throw new KnownApiError("Cannot delete the last remaining admin account", 400);
    }

    await prisma.admin.delete({ where: { id } });

    await recordAuditLog({
      adminId: me.id,
      action: "DELETE",
      entityType: "Admin",
      entityId: id,
      details: `Deleted admin "${target.username}"`,
    });

    return NextResponse.json({ ok: true });
  } catch (error) {
    return handleApiError(error);
  }
}
