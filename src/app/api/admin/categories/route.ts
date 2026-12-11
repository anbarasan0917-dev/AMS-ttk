import { NextRequest, NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { requireAdminSession } from "@/lib/session";
import { createCategorySchema } from "@/lib/validation";
import { handleApiError, KnownApiError } from "@/lib/apiHelpers";
import { recordAuditLog } from "@/lib/audit";

export async function GET(request: NextRequest) {
  try {
    await requireAdminSession();
    const { searchParams } = new URL(request.url);
    const type = searchParams.get("type");

    const where: Prisma.CategoryWhereInput = {};
    if (type === "INCOME" || type === "EXPENSE") {
      where.categoryType = type;
    }

    const categories = await prisma.category.findMany({
      where,
      orderBy: [{ categoryType: "asc" }, { categoryName: "asc" }],
      include: { _count: { select: { transactions: true } } },
    });

    return NextResponse.json({ categories });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(request: NextRequest) {
  try {
    const session = await requireAdminSession();
    const body = await request.json();
    const data = createCategorySchema.parse(body);

    const existing = await prisma.category.findUnique({
      where: { categoryName_categoryType: { categoryName: data.categoryName, categoryType: data.categoryType } },
    });
    if (existing) {
      throw new KnownApiError("A category with this name and type already exists", 409);
    }

    const category = await prisma.category.create({ data });

    await recordAuditLog({
      adminId: session.adminId!,
      action: "CREATE",
      entityType: "Category",
      entityId: category.id,
      details: `Created ${category.categoryType.toLowerCase()} category "${category.categoryName}"`,
    });

    return NextResponse.json({ category }, { status: 201 });
  } catch (error) {
    return handleApiError(error);
  }
}
