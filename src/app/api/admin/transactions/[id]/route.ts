import { NextRequest, NextResponse } from "next/server";
import { TransactionType } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { requireAdminSession } from "@/lib/session";
import { updateTransactionSchema } from "@/lib/validation";
import { handleApiError } from "@/lib/apiHelpers";
import { recordAuditLog } from "@/lib/audit";

export async function GET(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    await requireAdminSession();
    const { id } = await params;
    const transaction = await prisma.transaction.findUnique({
      where: { id },
      include: { member: true, category: true, event: true },
    });
    if (!transaction) {
      return NextResponse.json({ error: "Transaction not found" }, { status: 404 });
    }
    return NextResponse.json({ transaction });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function PATCH(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const session = await requireAdminSession();
    const { id } = await params;
    const body = await request.json();
    const data = updateTransactionSchema.parse(body);

    const existing = await prisma.transaction.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json({ error: "Transaction not found" }, { status: 404 });
    }

    const effectiveType = data.transactionType ?? existing.transactionType;

    if (data.categoryId) {
      const category = await prisma.category.findUnique({ where: { id: data.categoryId } });
      if (!category || category.categoryType !== effectiveType) {
        return NextResponse.json(
          { error: "Category does not match the transaction type" },
          { status: 400 }
        );
      }
    }

    if (data.memberId) {
      const member = await prisma.member.findUnique({ where: { id: data.memberId } });
      if (!member) {
        return NextResponse.json({ error: "Member not found" }, { status: 400 });
      }
    }

    if (data.eventId) {
      const event = await prisma.event.findUnique({ where: { id: data.eventId } });
      if (!event) {
        return NextResponse.json({ error: "Event not found" }, { status: 400 });
      }
    }

    const transaction = await prisma.transaction.update({
      where: { id },
      data: {
        ...(data.transactionType !== undefined && { transactionType: data.transactionType }),
        ...(data.memberId !== undefined && { memberId: data.memberId || null }),
        ...(data.categoryId !== undefined && { categoryId: data.categoryId }),
        ...(data.eventId !== undefined && { eventId: data.eventId || null }),
        ...(data.amount !== undefined && { amount: data.amount }),
        ...(data.description !== undefined && { description: data.description || null }),
        ...(data.transactionDate !== undefined && { transactionDate: data.transactionDate }),
      },
      include: { member: true, category: true, event: true },
    });

    await recordAuditLog({
      adminId: session.adminId!,
      action: "UPDATE",
      entityType: "Transaction",
      entityId: transaction.id,
      details: `Updated transaction ${transaction.transactionNumber}`,
    });

    return NextResponse.json({ transaction });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function DELETE(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const session = await requireAdminSession();
    const { id } = await params;

    const existing = await prisma.transaction.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json({ error: "Transaction not found" }, { status: 404 });
    }

    await prisma.transaction.delete({ where: { id } });

    await recordAuditLog({
      adminId: session.adminId!,
      action: "DELETE",
      entityType: "Transaction",
      entityId: id,
      details: `Deleted transaction ${existing.transactionNumber} (${existing.transactionType === TransactionType.INCOME ? "Income" : "Expense"} ₹${existing.amount})`,
    });

    return NextResponse.json({ ok: true });
  } catch (error) {
    return handleApiError(error);
  }
}
