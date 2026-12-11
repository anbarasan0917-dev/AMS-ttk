"use client";

import { useState } from "react";
import useSWR from "swr";
import { toast } from "sonner";
import { Plus, Pencil, Power } from "lucide-react";
import { fetcher, postJson, ApiError } from "@/lib/fetcher";
import { Badge } from "@/components/ui/Badge";
import { Modal } from "@/components/ui/Modal";
import { LoadingState, ErrorState, EmptyState } from "@/components/ui/States";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { inputClass, labelClass, primaryButtonClass, secondaryButtonClass } from "@/components/ui/formStyles";

interface Category {
  id: string;
  categoryName: string;
  categoryType: "INCOME" | "EXPENSE";
  status: "ACTIVE" | "INACTIVE";
  _count: { transactions: number };
}

export default function AdminCategoriesPage() {
  const [formOpen, setFormOpen] = useState(false);
  const [editingCategory, setEditingCategory] = useState<Category | null>(null);
  const [newCategoryType, setNewCategoryType] = useState<"INCOME" | "EXPENSE">("INCOME");

  const { data, error, isLoading, mutate } = useSWR<{ categories: Category[] }>(
    "/api/admin/categories",
    fetcher
  );

  const incomeCategories = data?.categories.filter((c) => c.categoryType === "INCOME") ?? [];
  const expenseCategories = data?.categories.filter((c) => c.categoryType === "EXPENSE") ?? [];

  async function handleToggleStatus(category: Category) {
    try {
      await postJson(`/api/admin/categories/${category.id}`, {
        status: category.status === "ACTIVE" ? "INACTIVE" : "ACTIVE",
      }, "PATCH");
      toast.success("Category updated");
      mutate();
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "Failed to update category");
    }
  }

  function openAddForm(type: "INCOME" | "EXPENSE") {
    setEditingCategory(null);
    setNewCategoryType(type);
    setFormOpen(true);
  }

  function renderTable(categories: Category[], type: "INCOME" | "EXPENSE") {
    if (isLoading) return <LoadingState />;
    if (categories.length === 0) return <EmptyState title={`No ${type.toLowerCase()} categories yet`} />;

    return (
      <div className="max-h-[60vh] overflow-auto rounded-xl border border-border bg-surface">
        <table className="w-full text-left text-sm">
          <thead className="sticky top-0 z-10 border-b border-border bg-surface-alt text-xs uppercase tracking-wide text-muted">
            <tr>
              <th className="px-4 py-3">Name</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3">Transactions</th>
              <th className="px-4 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {categories.map((c) => (
              <tr key={c.id} className="hover:bg-surface-alt/60">
                <td className="px-4 py-3 font-medium text-foreground">{c.categoryName}</td>
                <td className="px-4 py-3">
                  <Badge tone={c.status === "ACTIVE" ? "active" : "inactive"}>{c.status}</Badge>
                </td>
                <td className="px-4 py-3 text-muted">{c._count.transactions}</td>
                <td className="px-4 py-3 text-right">
                  <div className="flex justify-end gap-1">
                    <button
                      onClick={() => { setEditingCategory(c); setFormOpen(true); }}
                      className="rounded-md p-1.5 text-muted hover:bg-surface-alt hover:text-brand"
                      aria-label="Edit category"
                    >
                      <Pencil size={15} />
                    </button>
                    <ConfirmDialog
                      title={c.status === "ACTIVE" ? "Deactivate category?" : "Activate category?"}
                      description={`This will ${c.status === "ACTIVE" ? "deactivate" : "activate"} "${c.categoryName}".`}
                      confirmLabel={c.status === "ACTIVE" ? "Deactivate" : "Activate"}
                      destructive={c.status === "ACTIVE"}
                      onConfirm={() => handleToggleStatus(c)}
                      trigger={
                        <button className="rounded-md p-1.5 text-muted hover:bg-surface-alt hover:text-expense" aria-label="Toggle status">
                          <Power size={15} />
                        </button>
                      }
                    />
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-2xl font-semibold text-foreground">Categories</h1>
        <p className="text-sm text-muted">Manage income and expense categories.</p>
      </div>

      {error && <ErrorState description="Could not load categories." />}

      <div className="flex flex-col gap-3">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold text-income">Income Categories</h2>
          <button onClick={() => openAddForm("INCOME")} className={primaryButtonClass}>
            <Plus size={15} /> Add Income Category
          </button>
        </div>
        {renderTable(incomeCategories, "INCOME")}
      </div>

      <div className="flex flex-col gap-3">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold text-expense">Expense Categories</h2>
          <button onClick={() => openAddForm("EXPENSE")} className={primaryButtonClass}>
            <Plus size={15} /> Add Expense Category
          </button>
        </div>
        {renderTable(expenseCategories, "EXPENSE")}
      </div>

      <CategoryFormModal
        open={formOpen}
        category={editingCategory}
        defaultType={newCategoryType}
        onClose={() => setFormOpen(false)}
        onSaved={() => { setFormOpen(false); mutate(); }}
      />
    </div>
  );
}

function CategoryFormModal({
  open,
  category,
  defaultType,
  onClose,
  onSaved,
}: {
  open: boolean;
  category: Category | null;
  defaultType: "INCOME" | "EXPENSE";
  onClose: () => void;
  onSaved: () => void;
}) {
  const [categoryName, setCategoryName] = useState(category?.categoryName ?? "");
  const [saving, setSaving] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      if (category) {
        await postJson(`/api/admin/categories/${category.id}`, { categoryName }, "PATCH");
        toast.success("Category updated");
      } else {
        await postJson("/api/admin/categories", { categoryName, categoryType: defaultType });
        toast.success("Category added");
      }
      onSaved();
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "Failed to save category");
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={category ? "Edit Category" : `Add ${defaultType === "INCOME" ? "Income" : "Expense"} Category`}
      key={category?.id ?? defaultType}
    >
      <form onSubmit={handleSubmit} className="flex flex-col gap-4">
        <div className="flex flex-col gap-1">
          <label className={labelClass}>Category Name *</label>
          <input required value={categoryName} onChange={(e) => setCategoryName(e.target.value)} className={inputClass} />
        </div>
        <div className="mt-2 flex justify-end gap-2">
          <button type="button" onClick={onClose} className={secondaryButtonClass}>Cancel</button>
          <button type="submit" disabled={saving} className={primaryButtonClass}>
            {saving ? "Saving..." : "Save"}
          </button>
        </div>
      </form>
    </Modal>
  );
}
