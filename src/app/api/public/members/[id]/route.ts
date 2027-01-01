import { NextRequest, NextResponse } from "next/server";
import { TransactionType } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { handleApiError } from "@/lib/apiHelpers";
import { toNumber } from "@/lib/money";

export async function GET(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;

    const member = await prisma.member.findUnique({
      where: { id },
      select: { id: true, memberName: true, phoneNumber: true, profileImage: true },
    });

    if (!member) {
      return NextResponse.json({ error: "Member not found" }, { status: 404 });
    }

    const grouped = await prisma.transaction.groupBy({
      by: ["transactionType"],
      where: { memberId: id },
      _sum: { amount: true },
    });

    let totalIncome = 0;
    let totalExpense = 0;
    for (const row of grouped) {
      const amount = toNumber(row._sum.amount ?? 0);
      if (row.transactionType === TransactionType.INCOME) totalIncome = amount;
      else totalExpense = amount;
    }

    return NextResponse.json({
      member,
      summary: { totalIncome, totalExpense, balance: totalIncome - totalExpense },
    });
  } catch (error) {
    return handleApiError(error);
  }
}
