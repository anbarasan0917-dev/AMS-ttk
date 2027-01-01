import { Prisma, TransactionType } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { toNumber } from "@/lib/money";

export interface DateRangeFilter {
  from?: Date;
  to?: Date;
}

function dateRangeWhere(range?: DateRangeFilter): Prisma.TransactionWhereInput {
  if (!range?.from && !range?.to) return {};
  const transactionDate: Prisma.DateTimeFilter = {};
  if (range.from) transactionDate.gte = range.from;
  if (range.to) transactionDate.lte = range.to;
  return { transactionDate };
}

export async function getOverallTotals(range?: DateRangeFilter) {
  const where = dateRangeWhere(range);

  const [incomeAgg, expenseAgg, memberCount] = await Promise.all([
    prisma.transaction.aggregate({
      _sum: { amount: true },
      where: { ...where, transactionType: TransactionType.INCOME },
    }),
    prisma.transaction.aggregate({
      _sum: { amount: true },
      where: { ...where, transactionType: TransactionType.EXPENSE },
    }),
    prisma.member.count({ where: { status: "ACTIVE" } }),
  ]);

  const totalIncome = toNumber(incomeAgg._sum.amount ?? 0);
  const totalExpense = toNumber(expenseAgg._sum.amount ?? 0);

  return {
    totalIncome,
    totalExpense,
    currentBalance: totalIncome - totalExpense,
    totalMembers: memberCount,
  };
}

export async function getMemberWiseBalances(range?: DateRangeFilter) {
  const where = dateRangeWhere(range);

  const members = await prisma.member.findMany({
    orderBy: { memberName: "asc" },
    select: { id: true, memberName: true, status: true, profileImage: true, phoneNumber: true },
  });

  const grouped = await prisma.transaction.groupBy({
    by: ["memberId", "transactionType"],
    where: { ...where, memberId: { not: null } },
    _sum: { amount: true },
  });

  const byMember = new Map<string, { income: number; expense: number }>();
  for (const row of grouped) {
    if (!row.memberId) continue;
    const entry = byMember.get(row.memberId) ?? { income: 0, expense: 0 };
    const amount = toNumber(row._sum.amount ?? 0);
    if (row.transactionType === TransactionType.INCOME) entry.income += amount;
    else entry.expense += amount;
    byMember.set(row.memberId, entry);
  }

  return members.map((member) => {
    const totals = byMember.get(member.id) ?? { income: 0, expense: 0 };
    return {
      memberId: member.id,
      memberName: member.memberName,
      status: member.status,
      profileImage: member.profileImage,
      phoneNumber: member.phoneNumber,
      totalIncome: totals.income,
      totalExpense: totals.expense,
      balance: totals.income - totals.expense,
    };
  });
}

export async function getMonthlyOverview(months = 12) {
  const now = new Date();
  const start = new Date(now.getFullYear(), now.getMonth() - (months - 1), 1);

  const transactions = await prisma.transaction.findMany({
    where: { transactionDate: { gte: start } },
    select: { amount: true, transactionType: true, transactionDate: true },
  });

  const buckets = new Map<string, { income: number; expense: number }>();
  for (let i = 0; i < months; i++) {
    const d = new Date(now.getFullYear(), now.getMonth() - (months - 1 - i), 1);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
    buckets.set(key, { income: 0, expense: 0 });
  }

  for (const t of transactions) {
    const d = t.transactionDate;
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
    const bucket = buckets.get(key);
    if (!bucket) continue;
    const amount = toNumber(t.amount);
    if (t.transactionType === TransactionType.INCOME) bucket.income += amount;
    else bucket.expense += amount;
  }

  return Array.from(buckets.entries()).map(([month, totals]) => ({
    month,
    income: totals.income,
    expense: totals.expense,
    balance: totals.income - totals.expense,
  }));
}

export async function getCategoryBreakdown(type: TransactionType, range?: DateRangeFilter) {
  const where = dateRangeWhere(range);

  const grouped = await prisma.transaction.groupBy({
    by: ["categoryId"],
    where: { ...where, transactionType: type },
    _sum: { amount: true },
    _count: { _all: true },
  });

  const categories = await prisma.category.findMany({
    where: { id: { in: grouped.map((g) => g.categoryId) } },
    select: { id: true, categoryName: true },
  });
  const categoryMap = new Map(categories.map((c) => [c.id, c.categoryName]));

  return grouped
    .map((g) => ({
      categoryId: g.categoryId,
      categoryName: categoryMap.get(g.categoryId) ?? "Unknown",
      total: toNumber(g._sum.amount ?? 0),
      count: g._count._all,
    }))
    .sort((a, b) => b.total - a.total);
}
