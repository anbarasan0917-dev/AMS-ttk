import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAdminSession } from "@/lib/session";
import { updateMemberSchema } from "@/lib/validation";
import { handleApiError, KnownApiError } from "@/lib/apiHelpers";
import { recordAuditLog } from "@/lib/audit";
import { toNumber } from "@/lib/money";
import { TransactionType } from "@prisma/client";

export async function GET(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    await requireAdminSession();
    const { id } = await params;

    const member = await prisma.member.findUnique({
      where: { id },
      include: {
        transactions: {
          orderBy: { transactionDate: "desc" },
          include: { category: true },
        },
      },
    });

    if (!member) {
      return NextResponse.json({ error: "Member not found" }, { status: 404 });
    }

    let totalIncome = 0;
    let totalExpense = 0;
    for (const t of member.transactions) {
      const amount = toNumber(t.amount);
      if (t.transactionType === TransactionType.INCOME) totalIncome += amount;
      else totalExpense += amount;
    }

    return NextResponse.json({
      member,
      summary: { totalIncome, totalExpense, balance: totalIncome - totalExpense },
    });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function PATCH(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const session = await requireAdminSession();
    const { id } = await params;
    const body = await request.json();
    const data = updateMemberSchema.parse(body);

    const existing = await prisma.member.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json({ error: "Member not found" }, { status: 404 });
    }

    const member = await prisma.member.update({
      where: { id },
      data: {
        ...(data.memberName !== undefined && { memberName: data.memberName }),
        ...(data.phoneNumber !== undefined && { phoneNumber: data.phoneNumber || null }),
        ...(data.description !== undefined && { description: data.description || null }),
        ...(data.status !== undefined && { status: data.status }),
      },
    });

    await recordAuditLog({
      adminId: session.adminId!,
      action: "UPDATE",
      entityType: "Member",
      entityId: member.id,
      details: `Updated member "${member.memberName}"`,
    });

    return NextResponse.json({ member });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function DELETE(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const session = await requireAdminSession();
    const { id } = await params;

    const existing = await prisma.member.findUnique({
      where: { id },
      include: { _count: { select: { transactions: true } } },
    });
    if (!existing) {
      return NextResponse.json({ error: "Member not found" }, { status: 404 });
    }

    if (existing._count.transactions > 0) {
      throw new KnownApiError(
        "This member has existing transactions and cannot be deleted. Deactivate the member instead.",
        409
      );
    }

    await prisma.member.delete({ where: { id } });

    await recordAuditLog({
      adminId: session.adminId!,
      action: "DELETE",
      entityType: "Member",
      entityId: id,
      details: `Deleted member "${existing.memberName}"`,
    });

    return NextResponse.json({ ok: true });
  } catch (error) {
    return handleApiError(error);
  }
}
