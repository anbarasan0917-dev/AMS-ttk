import { NextRequest, NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { handleApiError } from "@/lib/apiHelpers";

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const type = searchParams.get("type");

    const where: Prisma.CategoryWhereInput = {};
    if (type === "INCOME" || type === "EXPENSE") {
      where.categoryType = type;
    }

    const categories = await prisma.category.findMany({
      where,
      orderBy: { categoryName: "asc" },
      select: { id: true, categoryName: true, categoryType: true, status: true },
    });
    return NextResponse.json({ categories });
  } catch (error) {
    return handleApiError(error);
  }
}
