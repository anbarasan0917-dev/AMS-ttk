import { NextRequest, NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { requireAdminSession } from "@/lib/session";
import { createMemberSchema } from "@/lib/validation";
import { handleApiError } from "@/lib/apiHelpers";
import { recordAuditLog } from "@/lib/audit";

export async function GET(request: NextRequest) {
  try {
    await requireAdminSession();

    const { searchParams } = new URL(request.url);
    const search = searchParams.get("search")?.trim();
    const status = searchParams.get("status");

    const where: Prisma.MemberWhereInput = {};
    if (search) {
      where.memberName = { contains: search, mode: "insensitive" };
    }
    if (status === "ACTIVE" || status === "INACTIVE") {
      where.status = status;
    }

    const members = await prisma.member.findMany({
      where,
      orderBy: { memberName: "asc" },
      include: { _count: { select: { transactions: true } } },
    });

    return NextResponse.json({ members });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(request: NextRequest) {
  try {
    const session = await requireAdminSession();
    const body = await request.json();
    const data = createMemberSchema.parse(body);

    const member = await prisma.member.create({
      data: {
        memberName: data.memberName,
        phoneNumber: data.phoneNumber || null,
        description: data.description || null,
      },
    });

    await recordAuditLog({
      adminId: session.adminId!,
      action: "CREATE",
      entityType: "Member",
      entityId: member.id,
      details: `Created member "${member.memberName}"`,
    });

    return NextResponse.json({ member }, { status: 201 });
  } catch (error) {
    return handleApiError(error);
  }
}
