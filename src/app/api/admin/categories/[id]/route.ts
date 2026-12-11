import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAdminSession } from "@/lib/session";
import { updateCategorySchema } from "@/lib/validation";
import { handleApiError, KnownApiError } from "@/lib/apiHelpers";
import { recordAuditLog } from "@/lib/audit";

export async function PATCH(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const session = await requireAdminSession();
    const { id } = await params;
    const body = await request.json();
    const data = updateCategorySchema.parse(body);

    const existing = await prisma.category.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json({ error: "Category not found" }, { status: 404 });
    }

    if (data.categoryName && data.categoryName !== existing.categoryName) {
      const duplicate = await prisma.category.findUnique({
        where: {
          categoryName_categoryType: { categoryName: data.categoryName, categoryType: existing.categoryType },
        },
      });
      if (duplicate) {
        throw new KnownApiError("A category with this name and type already exists", 409);
      }
    }

    const category = await prisma.category.update({
      where: { id },
      data: {
        ...(data.categoryName !== undefined && { categoryName: data.categoryName }),
        ...(data.status !== undefined && { status: data.status }),
      },
    });

    await recordAuditLog({
      adminId: session.adminId!,
      action: "UPDATE",
      entityType: "Category",
      entityId: category.id,
      details: `Updated category "${category.categoryName}"`,
    });

    return NextResponse.json({ category });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function DELETE(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const session = await requireAdminSession();
    const { id } = await params;

    const existing = await prisma.category.findUnique({
      where: { id },
      include: { _count: { select: { transactions: true } } },
    });
    if (!existing) {
      return NextResponse.json({ error: "Category not found" }, { status: 404 });
    }

    if (existing._count.transactions > 0) {
      throw new KnownApiError(
        "This category has existing transactions and cannot be deleted. Deactivate it instead.",
        409
      );
    }

    await prisma.category.delete({ where: { id } });

    await recordAuditLog({
      adminId: session.adminId!,
      action: "DELETE",
      entityType: "Category",
      entityId: id,
      details: `Deleted category "${existing.categoryName}"`,
    });

    return NextResponse.json({ ok: true });
  } catch (error) {
    return handleApiError(error);
  }
}
