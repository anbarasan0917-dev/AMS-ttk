"use client";

import { useState } from "react";
import useSWR from "swr";
import { toast } from "sonner";
import { Plus, Search } from "lucide-react";
import { fetcher, postJson, deleteRequest, ApiError } from "@/lib/fetcher";
import { TransactionTable, type TransactionRow } from "@/components/TransactionTable";
import { LoadingState, ErrorState } from "@/components/ui/States";
import { Modal } from "@/components/ui/Modal";
import { inputClass, labelClass, primaryButtonClass, secondaryButtonClass } from "@/components/ui/formStyles";

interface TransactionsResponse {
  transactions: TransactionRow[];
  total: number;
  page: number;
  pageSize: number;
}

interface MembersResponse {
  members: { id: string; memberName: string; status: string }[];
}

interface CategoriesResponse {
  categories: { id: string; categoryName: string; categoryType: string; status: string }[];
}

interface EventsResponse {
  events: { id: string; eventName: string; status: string }[];
}

export function AdminTransactionsView({
  fixedType,
  title,
  fixedEventId,
}: {
  fixedType?: "INCOME" | "EXPENSE";
  title: string;
  /** When set, the list and the add/edit form are locked to this event (used by the admin event detail page). */
  fixedEventId?: string;
}) {
  const [search, setSearch] = useState("");
  const [memberId, setMemberId] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [eventId, setEventId] = useState("");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [page, setPage] = useState(1);
  const [formOpen, setFormOpen] = useState(false);
  const [editingTransaction, setEditingTransaction] = useState<TransactionRow | null>(null);

  const { data: membersData } = useSWR<MembersResponse>("/api/admin/members", fetcher);
  const { data: categoriesData } = useSWR<CategoriesResponse>("/api/admin/categories", fetcher);
  const { data: eventsData } = useSWR<EventsResponse>(fixedEventId ? null : "/api/admin/events", fetcher);

  const params = new URLSearchParams({ page: String(page), pageSize: "20" });
  if (fixedType) params.set("type", fixedType);
  if (search) params.set("search", search);
  if (memberId) params.set("memberId", memberId);
  if (categoryId) params.set("categoryId", categoryId);
  if (fixedEventId) params.set("eventId", fixedEventId);
  else if (eventId) params.set("eventId", eventId);
  if (from) params.set("from", from);
  if (to) params.set("to", to);

  const { data, error, isLoading, mutate } = useSWR<TransactionsResponse>(
    `/api/admin/transactions?${params.toString()}`,
    fetcher
  );

  const totalPages = data ? Math.max(1, Math.ceil(data.total / data.pageSize)) : 1;
  const relevantCategories = categoriesData?.categories.filter(
    (c) => !fixedType || c.categoryType === fixedType
  );

  async function handleDelete(t: TransactionRow) {
    try {
      await deleteRequest(`/api/admin/transactions/${t.id}`);
      toast.success("Transaction deleted");
      mutate();
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "Failed to delete transaction");
    }
  }

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold text-foreground">{title}</h1>
          <p className="text-sm text-muted">Record and manage {fixedType ? fixedType.toLowerCase() : "income and expense"} transactions.</p>
        </div>
        <button onClick={() => { setEditingTransaction(null); setFormOpen(true); }} className={primaryButtonClass}>
          <Plus size={16} /> Add {fixedType === "EXPENSE" ? "Expense" : fixedType === "INCOME" ? "Income" : "Transaction"}
        </button>
      </div>

      <div className="flex flex-nowrap items-center gap-3 overflow-x-auto rounded-xl border border-border bg-surface p-4">
        <div className="relative min-w-45 flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted" size={16} />
          <input
            value={search}
            onChange={(e) => { setSearch(e.target.value); setPage(1); }}
            placeholder="Search..."
            className={`${inputClass} pl-9`}
          />
        </div>
        <select value={memberId} onChange={(e) => { setMemberId(e.target.value); setPage(1); }} className={`${inputClass} w-auto shrink-0`}>
          <option value="">All members</option>
          {membersData?.members.map((m) => <option key={m.id} value={m.id}>{m.memberName}</option>)}
        </select>
        <select value={categoryId} onChange={(e) => { setCategoryId(e.target.value); setPage(1); }} className={`${inputClass} w-auto shrink-0`}>
          <option value="">All categories</option>
          {relevantCategories?.map((c) => <option key={c.id} value={c.id}>{c.categoryName}</option>)}
        </select>
        {!fixedEventId && (
          <select value={eventId} onChange={(e) => { setEventId(e.target.value); setPage(1); }} className={`${inputClass} w-auto shrink-0`}>
            <option value="">All events</option>
            {eventsData?.events.map((ev) => <option key={ev.id} value={ev.id}>{ev.eventName}</option>)}
          </select>
        )}
        <div className="flex shrink-0 items-center gap-1.5">
          <input
            type="date"
            aria-label="From date"
            value={from}
            onChange={(e) => { setFrom(e.target.value); setPage(1); }}
            className={`${inputClass} w-auto`}
          />
          <span className="text-sm text-muted">to</span>
          <input
            type="date"
            aria-label="To date"
            value={to}
            onChange={(e) => { setTo(e.target.value); setPage(1); }}
            className={`${inputClass} w-auto`}
          />
        </div>
      </div>

      {isLoading && <LoadingState />}
      {error && <ErrorState description="Could not load transactions." />}

      {data && (
        <>
          <TransactionTable
            transactions={data.transactions}
            onEdit={(t) => { setEditingTransaction(t); setFormOpen(true); }}
            onDelete={handleDelete}
            memberLinkScope="admin"
          />
          {totalPages > 1 && (
            <div className="flex items-center justify-between text-sm text-muted">
              <span>Page {data.page} of {totalPages} &middot; {data.total} transactions</span>
              <div className="flex gap-2">
                <button disabled={page <= 1} onClick={() => setPage((p) => p - 1)} className="rounded-lg border border-border px-3 py-1.5 disabled:opacity-40">
                  Previous
                </button>
                <button disabled={page >= totalPages} onClick={() => setPage((p) => p + 1)} className="rounded-lg border border-border px-3 py-1.5 disabled:opacity-40">
                  Next
                </button>
              </div>
            </div>
          )}
        </>
      )}

      <TransactionFormModal
        open={formOpen}
        fixedType={fixedType}
        fixedEventId={fixedEventId}
        transaction={editingTransaction}
        members={membersData?.members ?? []}
        categories={categoriesData?.categories ?? []}
        events={eventsData?.events ?? []}
        onClose={() => setFormOpen(false)}
        onSaved={() => { setFormOpen(false); mutate(); }}
      />
    </div>
  );
}

function toDateInputValue(date: string | Date): string {
  const d = new Date(date);
  return d.toISOString().slice(0, 10);
}

function TransactionFormModal({
  open,
  fixedType,
  fixedEventId,
  transaction,
  members,
  categories,
  events,
  onClose,
  onSaved,
}: {
  open: boolean;
  fixedType?: "INCOME" | "EXPENSE";
  fixedEventId?: string;
  transaction: TransactionRow | null;
  members: { id: string; memberName: string; status: string }[];
  categories: { id: string; categoryName: string; categoryType: string; status: string }[];
  events: { id: string; eventName: string; status: string }[];
  onClose: () => void;
  onSaved: () => void;
}) {
  const [transactionType, setTransactionType] = useState<"INCOME" | "EXPENSE">(
    transaction?.transactionType ?? fixedType ?? "INCOME"
  );
  const [memberId, setMemberId] = useState(transaction?.member?.id ?? "");
  const [categoryId, setCategoryId] = useState(transaction?.category.id ?? "");
  const [eventId, setEventId] = useState(fixedEventId ?? transaction?.event?.id ?? "");
  const [amount, setAmount] = useState(transaction ? String(transaction.amount) : "");
  const [description, setDescription] = useState(transaction?.description ?? "");
  const [transactionDate, setTransactionDate] = useState(
    transaction ? toDateInputValue(transaction.transactionDate) : toDateInputValue(new Date())
  );
  const [saving, setSaving] = useState(false);

  const availableCategories = categories.filter(
    (c) => c.categoryType === transactionType && (c.status === "ACTIVE" || c.id === categoryId)
  );
  const availableMembers = members.filter((m) => m.status === "ACTIVE" || m.id === memberId);
  const availableEvents = events.filter((ev) => ev.status === "ACTIVE" || ev.id === eventId);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        transactionType,
        memberId: memberId || null,
        categoryId,
        eventId: (fixedEventId ?? eventId) || null,
        amount: Number(amount),
        description,
        transactionDate,
      };
      if (transaction) {
        await postJson(`/api/admin/transactions/${transaction.id}`, payload, "PATCH");
        toast.success("Transaction updated");
      } else {
        await postJson("/api/admin/transactions", payload);
        toast.success("Transaction added");
      }
      onSaved();
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "Failed to save transaction");
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal open={open} onClose={onClose} title={transaction ? "Edit Transaction" : "Add Transaction"} key={transaction?.id ?? "new"}>
      <form onSubmit={handleSubmit} className="flex flex-col gap-4">
        {!fixedType && (
          <div className="flex flex-col gap-1">
            <label className={labelClass}>Type *</label>
            <select
              value={transactionType}
              onChange={(e) => { setTransactionType(e.target.value as "INCOME" | "EXPENSE"); setCategoryId(""); }}
              className={inputClass}
            >
              <option value="INCOME">Income</option>
              <option value="EXPENSE">Expense</option>
            </select>
          </div>
        )}
        <div className="flex flex-col gap-1">
          <label className={labelClass}>Category *</label>
          <select required value={categoryId} onChange={(e) => setCategoryId(e.target.value)} className={inputClass}>
            <option value="">Select category</option>
            {availableCategories.map((c) => <option key={c.id} value={c.id}>{c.categoryName}</option>)}
          </select>
        </div>
        <div className="flex flex-col gap-1">
          <label className={labelClass}>Member (optional)</label>
          <select value={memberId} onChange={(e) => setMemberId(e.target.value)} className={inputClass}>
            <option value="">General / No member</option>
            {availableMembers.map((m) => <option key={m.id} value={m.id}>{m.memberName}</option>)}
          </select>
        </div>
        {!fixedEventId && (
          <div className="flex flex-col gap-1">
            <label className={labelClass}>Event (optional)</label>
            <select value={eventId} onChange={(e) => setEventId(e.target.value)} className={inputClass}>
              <option value="">No event</option>
              {availableEvents.map((ev) => <option key={ev.id} value={ev.id}>{ev.eventName}</option>)}
            </select>
          </div>
        )}
        <div className="flex flex-col gap-1">
          <label className={labelClass}>Amount (₹) *</label>
          <input
            required
            type="number"
            min="0.01"
            step="0.01"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            className={inputClass}
          />
        </div>
        <div className="flex flex-col gap-1">
          <label className={labelClass}>Transaction Date *</label>
          <input required type="date" value={transactionDate} onChange={(e) => setTransactionDate(e.target.value)} className={inputClass} />
        </div>
        <div className="flex flex-col gap-1">
          <label className={labelClass}>Description</label>
          <textarea value={description} onChange={(e) => setDescription(e.target.value)} className={inputClass} rows={2} />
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
