import { NextResponse } from "next/server";
import { TransactionType } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { handleApiError } from "@/lib/apiHelpers";
import { getOverallTotals, getMemberWiseBalances, getMonthlyOverview } from "@/lib/finance";
import { toNumber } from "@/lib/money";

export async function GET() {
  try {
    const [totals, memberBalances, monthlyOverview, recentTransactions, recentIncome, recentExpense] =
      await Promise.all([
        getOverallTotals(),
        getMemberWiseBalances(),
        getMonthlyOverview(12),
        prisma.transaction.findMany({
          orderBy: { transactionDate: "desc" },
          take: 10,
          include: { member: true, category: true },
        }),
        prisma.transaction.findMany({
          where: { transactionType: TransactionType.INCOME },
          orderBy: { transactionDate: "desc" },
          take: 5,
          include: { member: true, category: true },
        }),
        prisma.transaction.findMany({
          where: { transactionType: TransactionType.EXPENSE },
          orderBy: { transactionDate: "desc" },
          take: 5,
          include: { member: true, category: true },
        }),
      ]);

    const serialize = (t: typeof recentTransactions[number]) => ({
      id: t.id,
      transactionNumber: t.transactionNumber,
      transactionType: t.transactionType,
      amount: toNumber(t.amount),
      description: t.description,
      transactionDate: t.transactionDate,
      member: t.member ? { id: t.member.id, memberName: t.member.memberName } : null,
      category: { id: t.category.id, categoryName: t.category.categoryName },
    });

    return NextResponse.json({
      totals,
      memberBalances,
      monthlyOverview,
      recentTransactions: recentTransactions.map(serialize),
      recentIncome: recentIncome.map(serialize),
      recentExpense: recentExpense.map(serialize),
    });
  } catch (error) {
    return handleApiError(error);
  }
}
