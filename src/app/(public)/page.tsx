import { TrendingUp, TrendingDown, Wallet, Users } from "lucide-react";
import { TransactionType } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { getOverallTotals, getMemberWiseBalances, getMonthlyOverview } from "@/lib/finance";
import { toNumber, formatINR } from "@/lib/money";
import { SummaryCard } from "@/components/ui/SummaryCard";
import { TransactionTable, type TransactionRow } from "@/components/TransactionTable";
import { IncomeVsExpenseChart, MonthlyOverviewChart } from "@/components/DashboardCharts";
import { EmptyState } from "@/components/ui/States";
import { MemberProfileTrigger } from "@/components/MemberProfileTrigger";

export const dynamic = "force-dynamic";

async function getRecent(type?: "INCOME" | "EXPENSE", take = 10) {
  const transactions = await prisma.transaction.findMany({
    where: type ? { transactionType: type } : {},
    orderBy: { transactionDate: "desc" },
    take,
    include: { member: true, category: true },
  });
  return transactions.map<TransactionRow>((t) => ({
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
  }));
}

export default async function PublicDashboardPage() {
  const [totals, memberBalances, monthlyOverview, recentTransactions, recentIncome, recentExpense] =
    await Promise.all([
      getOverallTotals(),
      getMemberWiseBalances(),
      getMonthlyOverview(12),
      getRecent(undefined, 8),
      getRecent(TransactionType.INCOME, 5),
      getRecent(TransactionType.EXPENSE, 5),
    ]);

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-2xl font-semibold text-foreground">Account Dashboard</h1>
        <p className="text-sm text-muted">A live view of the shared account&apos;s income, expenses and balance.</p>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <SummaryCard label="Total Income" value={formatINR(totals.totalIncome)} icon={TrendingUp} tone="income" />
        <SummaryCard label="Total Expenses" value={formatINR(totals.totalExpense)} icon={TrendingDown} tone="expense" />
        <SummaryCard label="Current Balance" value={formatINR(totals.currentBalance)} icon={Wallet} tone="brand" />
        <SummaryCard label="Total Members" value={String(totals.totalMembers)} icon={Users} tone="default" />
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <div className="rounded-xl border border-border bg-surface p-4 sm:p-5">
          <h2 className="mb-2 text-sm font-semibold text-foreground">Income vs Expense</h2>
          <IncomeVsExpenseChart totalIncome={totals.totalIncome} totalExpense={totals.totalExpense} />
        </div>
        <div className="rounded-xl border border-border bg-surface p-4 sm:p-5">
          <h2 className="mb-2 text-sm font-semibold text-foreground">Monthly Financial Overview</h2>
          <MonthlyOverviewChart data={monthlyOverview} />
        </div>
      </div>

      <div className="rounded-xl border border-border bg-surface p-4 sm:p-5">
        <h2 className="mb-3 text-sm font-semibold text-foreground">Member-wise Balance Summary</h2>
        {memberBalances.length === 0 ? (
          <EmptyState title="No members yet" />
        ) : (
          <div className="max-h-[50vh] overflow-auto">
            <table className="w-full text-left text-sm">
              <thead className="sticky top-0 z-10 bg-surface text-xs uppercase tracking-wide text-muted">
                <tr>
                  <th className="px-3 py-2">Member</th>
                  <th className="px-3 py-2 text-right">Income</th>
                  <th className="px-3 py-2 text-right">Expense</th>
                  <th className="px-3 py-2 text-right">Balance</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {memberBalances.map((m) => (
                  <tr key={m.memberId}>
                    <td className="px-3 py-2 font-medium text-foreground">
                      <MemberProfileTrigger
                        memberId={m.memberId}
                        memberName={m.memberName}
                        profileImage={m.profileImage}
                        scope="public"
                      />
                    </td>
                    <td className="px-3 py-2 text-right text-income">{formatINR(m.totalIncome)}</td>
                    <td className="px-3 py-2 text-right text-expense">{formatINR(m.totalExpense)}</td>
                    <td className="px-3 py-2 text-right font-semibold text-foreground">{formatINR(m.balance)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <div>
          <h2 className="mb-3 text-sm font-semibold text-foreground">Recent Income</h2>
          <TransactionTable transactions={recentIncome} memberLinkScope="public" />
        </div>
        <div>
          <h2 className="mb-3 text-sm font-semibold text-foreground">Recent Expenses</h2>
          <TransactionTable transactions={recentExpense} memberLinkScope="public" />
        </div>
      </div>

      <div>
        <h2 className="mb-3 text-sm font-semibold text-foreground">Recent Transactions</h2>
        <TransactionTable transactions={recentTransactions} memberLinkScope="public" />
      </div>
    </div>
  );
}
