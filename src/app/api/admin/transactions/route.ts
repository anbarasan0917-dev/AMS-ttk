import { NextRequest, NextResponse } from "next/server";
import { Prisma, TransactionType } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { requireAdminSession } from "@/lib/session";
import { createTransactionSchema } from "@/lib/validation";
import { handleApiError, generateTransactionNumber } from "@/lib/apiHelpers";
import { recordAuditLog } from "@/lib/audit";

export function buildTransactionWhere(searchParams: URLSearchParams): Prisma.TransactionWhereInput {
  const where: Prisma.TransactionWhereInput = {};

  const type = searchParams.get("type");
  if (type === "INCOME" || type === "EXPENSE") {
    where.transactionType = type;
  }

  const memberId = searchParams.get("memberId");
  if (memberId) where.memberId = memberId;

  const categoryId = searchParams.get("categoryId");
  if (categoryId) where.categoryId = categoryId;

  const eventId = searchParams.get("eventId");
  if (eventId) where.eventId = eventId;

  const from = searchParams.get("from");
  const to = searchParams.get("to");
  if (from || to) {
    where.transactionDate = {};
    if (from) where.transactionDate.gte = new Date(from);
    if (to) {
      const toDate = new Date(to);
      toDate.setHours(23, 59, 59, 999);
      where.transactionDate.lte = toDate;
    }
  }

  const search = searchParams.get("search")?.trim();
  if (search) {
    where.OR = [
      { description: { contains: search, mode: "insensitive" } },
      { transactionNumber: { contains: search, mode: "insensitive" } },
      { member: { memberName: { contains: search, mode: "insensitive" } } },
      { category: { categoryName: { contains: search, mode: "insensitive" } } },
    ];
  }

  return where;
}

export async function GET(request: NextRequest) {
  try {
    await requireAdminSession();
    const { searchParams } = new URL(request.url);
    const where = buildTransactionWhere(searchParams);

    const page = Math.max(1, Number(searchParams.get("page") ?? "1"));
    const pageSize = Math.min(100, Math.max(1, Number(searchParams.get("pageSize") ?? "25")));

    const [transactions, total] = await Promise.all([
      prisma.transaction.findMany({
        where,
        orderBy: { transactionDate: "desc" },
        include: { member: true, category: true, event: true },
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
      prisma.transaction.count({ where }),
    ]);

    return NextResponse.json({ transactions, total, page, pageSize });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(request: NextRequest) {
  try {
    const session = await requireAdminSession();
    const body = await request.json();
    const data = createTransactionSchema.parse(body);

    const category = await prisma.category.findUnique({ where: { id: data.categoryId } });
    if (!category || category.categoryType !== data.transactionType) {
      return NextResponse.json(
        { error: "Category does not match the transaction type" },
        { status: 400 }
      );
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

    const transaction = await prisma.transaction.create({
      data: {
        transactionNumber: generateTransactionNumber(data.transactionType as TransactionType),
        transactionType: data.transactionType,
        memberId: data.memberId || null,
        categoryId: data.categoryId,
        eventId: data.eventId || null,
        amount: data.amount,
        description: data.description || null,
        transactionDate: data.transactionDate,
      },
      include: { member: true, category: true, event: true },
    });

    await recordAuditLog({
      adminId: session.adminId!,
      action: "CREATE",
      entityType: "Transaction",
      entityId: transaction.id,
      details: `Created ${transaction.transactionType.toLowerCase()} transaction ${transaction.transactionNumber} for ₹${transaction.amount}`,
    });

    return NextResponse.json({ transaction }, { status: 201 });
  } catch (error) {
    return handleApiError(error);
  }
}
