"use client";

import useSWR from "swr";
import { fetcher } from "@/lib/fetcher";
import { Badge } from "@/components/ui/Badge";
import { LoadingState, ErrorState, EmptyState } from "@/components/ui/States";

interface Category {
  id: string;
  categoryName: string;
  categoryType: "INCOME" | "EXPENSE";
  status: "ACTIVE" | "INACTIVE";
}

function CategoryTable({ categories, type }: { categories: Category[]; type: "INCOME" | "EXPENSE" }) {
  if (categories.length === 0) {
    return <EmptyState title={`No ${type.toLowerCase()} categories yet`} />;
  }

  return (
    <div className="max-h-[60vh] overflow-auto rounded-xl border border-border bg-surface">
      <table className="w-full text-left text-sm">
        <thead className="sticky top-0 z-10 border-b border-border bg-surface-alt text-xs uppercase tracking-wide text-muted">
          <tr>
            <th className="px-4 py-3">Name</th>
            <th className="px-4 py-3">Status</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-border">
          {categories.map((c) => (
            <tr key={c.id} className="hover:bg-surface-alt/60">
              <td className="px-4 py-3 font-medium text-foreground">{c.categoryName}</td>
              <td className="px-4 py-3">
                <Badge tone={c.status === "ACTIVE" ? "active" : "inactive"}>{c.status}</Badge>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default function PublicCategoriesPage() {
  const { data, error, isLoading } = useSWR<{ categories: Category[] }>("/api/public/categories", fetcher);

  const incomeCategories = data?.categories.filter((c) => c.categoryType === "INCOME") ?? [];
  const expenseCategories = data?.categories.filter((c) => c.categoryType === "EXPENSE") ?? [];

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-2xl font-semibold text-foreground">Categories</h1>
        <p className="text-sm text-muted">Income and expense categories used across the shared account.</p>
      </div>

      {isLoading && <LoadingState />}
      {error && <ErrorState description="Could not load categories." />}

      {data && (
        <>
          <div className="flex flex-col gap-3">
            <h2 className="text-sm font-semibold text-income">Income Categories</h2>
            <CategoryTable categories={incomeCategories} type="INCOME" />
          </div>

          <div className="flex flex-col gap-3">
            <h2 className="text-sm font-semibold text-expense">Expense Categories</h2>
            <CategoryTable categories={expenseCategories} type="EXPENSE" />
          </div>
        </>
      )}
    </div>
  );
}
