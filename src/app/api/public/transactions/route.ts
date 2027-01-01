import { NextRequest, NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { handleApiError } from "@/lib/apiHelpers";
import { toNumber } from "@/lib/money";

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const where: Prisma.TransactionWhereInput = {};

    const type = searchParams.get("type");
    if (type === "INCOME" || type === "EXPENSE") {
      where.transactionType = type;
    }

    const memberId = searchParams.get("memberId");
    if (memberId) where.memberId = memberId;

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

    const page = Math.max(1, Number(searchParams.get("page") ?? "1"));
    const pageSize = Math.min(50, Math.max(1, Number(searchParams.get("pageSize") ?? "20")));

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

    return NextResponse.json({
      transactions: transactions.map((t) => ({
        id: t.id,
        transactionNumber: t.transactionNumber,
        transactionType: t.transactionType,
        amount: toNumber(t.amount),
        description: t.description,
        transactionDate: t.transactionDate,
        member: t.member
          ? {
              id: t.member.id,
              memberName: t.member.memberName,
              profileImage: t.member.profileImage,
              phoneNumber: t.member.phoneNumber,
            }
          : null,
        category: { id: t.category.id, categoryName: t.category.categoryName },
        event: t.event ? { id: t.event.id, eventName: t.event.eventName } : null,
      })),
      total,
      page,
      pageSize,
    });
  } catch (error) {
    return handleApiError(error);
  }
}
