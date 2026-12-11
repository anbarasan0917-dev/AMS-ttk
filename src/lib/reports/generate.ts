import { TransactionType } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { toNumber } from "@/lib/money";
import type { ReportResult, ReportType } from "@/lib/reports/types";

export interface ReportParams {
  from?: Date;
  to?: Date;
  memberId?: string;
  categoryId?: string;
}

function formatDateLabel(from?: Date, to?: Date): string {
  if (!from && !to) return "All time";
  const fmt = (d: Date) => d.toLocaleDateString("en-IN", { year: "numeric", month: "short", day: "numeric" });
  if (from && to) return `${fmt(from)} to ${fmt(to)}`;
  if (from) return `From ${fmt(from)}`;
  return `Up to ${fmt(to!)}`;
}

export async function generateReport(type: ReportType, params: ReportParams): Promise<ReportResult> {
  const generatedAt = new Date();
  const subtitle = formatDateLabel(params.from, params.to);

  const dateWhere = params.from || params.to ? {
    transactionDate: {
      ...(params.from && { gte: params.from }),
      ...(params.to && { lte: new Date(new Date(params.to).setHours(23, 59, 59, 999)) }),
    },
  } : {};

  switch (type) {
    case "overall": {
      const transactions = await prisma.transaction.findMany({
        where: dateWhere,
        orderBy: { transactionDate: "asc" },
        include: { member: true, category: true },
      });
      let totalIncome = 0;
      let totalExpense = 0;
      const rows = transactions.map((t) => {
        const amount = toNumber(t.amount);
        if (t.transactionType === TransactionType.INCOME) totalIncome += amount;
        else totalExpense += amount;
        return {
          date: t.transactionDate.toLocaleDateString("en-IN"),
          transactionNumber: t.transactionNumber,
          type: t.transactionType,
          member: t.member?.memberName ?? "General",
          category: t.category.categoryName,
          description: t.description ?? "",
          amount: amount.toFixed(2),
        };
      });
      return {
        title: "Overall Account Statement",
        subtitle,
        columns: [
          { key: "date", label: "Date" },
          { key: "transactionNumber", label: "Txn No." },
          { key: "type", label: "Type" },
          { key: "member", label: "Member" },
          { key: "category", label: "Category" },
          { key: "description", label: "Description" },
          { key: "amount", label: "Amount (₹)", align: "right" },
        ],
        rows,
        totals: {
          totalIncome: totalIncome.toFixed(2),
          totalExpense: totalExpense.toFixed(2),
          balance: (totalIncome - totalExpense).toFixed(2),
        },
        generatedAt,
      };
    }

    case "date-wise": {
      const transactions = await prisma.transaction.findMany({
        where: dateWhere,
        orderBy: { transactionDate: "asc" },
        include: { member: true, category: true },
      });
      const rows = transactions.map((t) => ({
        date: t.transactionDate.toLocaleDateString("en-IN"),
        transactionNumber: t.transactionNumber,
        type: t.transactionType,
        member: t.member?.memberName ?? "General",
        category: t.category.categoryName,
        amount: toNumber(t.amount).toFixed(2),
      }));
      return {
        title: "Date-wise Transaction Report",
        subtitle,
        columns: [
          { key: "date", label: "Date" },
          { key: "transactionNumber", label: "Txn No." },
          { key: "type", label: "Type" },
          { key: "member", label: "Member" },
          { key: "category", label: "Category" },
          { key: "amount", label: "Amount (₹)", align: "right" },
        ],
        rows,
        generatedAt,
      };
    }

    case "member-income":
    case "member-expense": {
      const transactionType = type === "member-income" ? TransactionType.INCOME : TransactionType.EXPENSE;
      const grouped = await prisma.transaction.groupBy({
        by: ["memberId"],
        where: { ...dateWhere, transactionType, memberId: { not: null } },
        _sum: { amount: true },
        _count: { _all: true },
      });
      const members = await prisma.member.findMany({
        where: { id: { in: grouped.map((g) => g.memberId!) } },
      });
      const memberMap = new Map(members.map((m) => [m.id, m.memberName]));
      let total = 0;
      const rows = grouped
        .map((g) => {
          const amount = toNumber(g._sum.amount ?? 0);
          total += amount;
          return {
            member: memberMap.get(g.memberId!) ?? "Unknown",
            transactionCount: g._count._all,
            amount: amount.toFixed(2),
          };
        })
        .sort((a, b) => Number(b.amount) - Number(a.amount));
      return {
        title: type === "member-income" ? "Member-wise Income Report" : "Member-wise Expense Report",
        subtitle,
        columns: [
          { key: "member", label: "Member" },
          { key: "transactionCount", label: "Transactions", align: "right" },
          { key: "amount", label: "Amount (₹)", align: "right" },
        ],
        rows,
        totals: { total: total.toFixed(2) },
        generatedAt,
      };
    }

    case "category-expense": {
      const grouped = await prisma.transaction.groupBy({
        by: ["categoryId"],
        where: { ...dateWhere, transactionType: TransactionType.EXPENSE },
        _sum: { amount: true },
        _count: { _all: true },
      });
      const categories = await prisma.category.findMany({
        where: { id: { in: grouped.map((g) => g.categoryId) } },
      });
      const categoryMap = new Map(categories.map((c) => [c.id, c.categoryName]));
      let total = 0;
      const rows = grouped
        .map((g) => {
          const amount = toNumber(g._sum.amount ?? 0);
          total += amount;
          return {
            category: categoryMap.get(g.categoryId) ?? "Unknown",
            transactionCount: g._count._all,
            amount: amount.toFixed(2),
          };
        })
        .sort((a, b) => Number(b.amount) - Number(a.amount));
      return {
        title: "Category-wise Expense Report",
        subtitle,
        columns: [
          { key: "category", label: "Category" },
          { key: "transactionCount", label: "Transactions", align: "right" },
          { key: "amount", label: "Amount (₹)", align: "right" },
        ],
        rows,
        totals: { total: total.toFixed(2) },
        generatedAt,
      };
    }

    case "monthly-income":
    case "monthly-expense": {
      const transactionType = type === "monthly-income" ? TransactionType.INCOME : TransactionType.EXPENSE;
      const transactions = await prisma.transaction.findMany({
        where: { ...dateWhere, transactionType },
        select: { amount: true, transactionDate: true },
      });
      const buckets = new Map<string, number>();
      for (const t of transactions) {
        const d = t.transactionDate;
        const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
        buckets.set(key, (buckets.get(key) ?? 0) + toNumber(t.amount));
      }
      let total = 0;
      const rows = Array.from(buckets.entries())
        .sort(([a], [b]) => a.localeCompare(b))
        .map(([month, amount]) => {
          total += amount;
          return { month, amount: amount.toFixed(2) };
        });
      return {
        title: type === "monthly-income" ? "Monthly Income Report" : "Monthly Expense Report",
        subtitle,
        columns: [
          { key: "month", label: "Month" },
          { key: "amount", label: "Amount (₹)", align: "right" },
        ],
        rows,
        totals: { total: total.toFixed(2) },
        generatedAt,
      };
    }

    case "yearly-summary": {
      const transactions = await prisma.transaction.findMany({
        where: dateWhere,
        select: { amount: true, transactionType: true, transactionDate: true },
      });
      const buckets = new Map<string, { income: number; expense: number }>();
      for (const t of transactions) {
        const year = String(t.transactionDate.getFullYear());
        const bucket = buckets.get(year) ?? { income: 0, expense: 0 };
        const amount = toNumber(t.amount);
        if (t.transactionType === TransactionType.INCOME) bucket.income += amount;
        else bucket.expense += amount;
        buckets.set(year, bucket);
      }
      const rows = Array.from(buckets.entries())
        .sort(([a], [b]) => a.localeCompare(b))
        .map(([year, totals]) => ({
          year,
          income: totals.income.toFixed(2),
          expense: totals.expense.toFixed(2),
          balance: (totals.income - totals.expense).toFixed(2),
        }));
      return {
        title: "Yearly Financial Summary",
        subtitle,
        columns: [
          { key: "year", label: "Year" },
          { key: "income", label: "Income (₹)", align: "right" },
          { key: "expense", label: "Expense (₹)", align: "right" },
          { key: "balance", label: "Balance (₹)", align: "right" },
        ],
        rows,
        generatedAt,
      };
    }

    default:
      throw new Error(`Unknown report type: ${type}`);
  }
}
