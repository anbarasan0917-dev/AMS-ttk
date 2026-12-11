"use client";

import { useState } from "react";
import useSWR from "swr";
import { toast } from "sonner";
import { Plus, Search, Pencil, Eye, Power } from "lucide-react";
import { fetcher, postJson, ApiError } from "@/lib/fetcher";
import { formatINR } from "@/lib/money";
import { Badge } from "@/components/ui/Badge";
import { Modal } from "@/components/ui/Modal";
import { LoadingState, ErrorState, EmptyState } from "@/components/ui/States";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { inputClass, labelClass, primaryButtonClass, secondaryButtonClass } from "@/components/ui/formStyles";
import { TransactionTable, type TransactionRow } from "@/components/TransactionTable";

interface Member {
  id: string;
  memberName: string;
  phoneNumber: string | null;
  description: string | null;
  status: "ACTIVE" | "INACTIVE";
  createdAt: string;
  _count: { transactions: number };
}

interface MembersResponse {
  members: Member[];
}

interface MemberDetailResponse {
  member: Member & { transactions: (TransactionRow & { category: { categoryName: string } })[] };
  summary: { totalIncome: number; totalExpense: number; balance: number };
}

export default function AdminMembersPage() {
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [formOpen, setFormOpen] = useState(false);
  const [editingMember, setEditingMember] = useState<Member | null>(null);
  const [viewingMemberId, setViewingMemberId] = useState<string | null>(null);

  const params = new URLSearchParams();
  if (search) params.set("search", search);
  if (statusFilter) params.set("status", statusFilter);

  const { data, error, isLoading, mutate } = useSWR<MembersResponse>(
    `/api/admin/members?${params.toString()}`,
    fetcher
  );

  async function handleToggleStatus(member: Member) {
    try {
      await postJson(`/api/admin/members/${member.id}`, {
        status: member.status === "ACTIVE" ? "INACTIVE" : "ACTIVE",
      }, "PATCH");
      toast.success(`Member ${member.status === "ACTIVE" ? "deactivated" : "activated"}`);
      mutate();
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "Failed to update member");
    }
  }

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold text-foreground">Members</h1>
          <p className="text-sm text-muted">Manage members of the shared account.</p>
        </div>
        <button
          onClick={() => { setEditingMember(null); setFormOpen(true); }}
          className={primaryButtonClass}
        >
          <Plus size={16} /> Add Member
        </button>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-50">
          <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted" size={16} />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search members..."
            className={`${inputClass} pl-9`}
          />
        </div>
        <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className={`${inputClass} w-auto`}>
          <option value="">All statuses</option>
          <option value="ACTIVE">Active</option>
          <option value="INACTIVE">Inactive</option>
        </select>
      </div>

      {isLoading && <LoadingState />}
      {error && <ErrorState description="Could not load members." />}
      {data && data.members.length === 0 && (
        <EmptyState title="No members found" description="Add a member to get started." />
      )}

      {data && data.members.length > 0 && (
        <div className="max-h-[60vh] overflow-auto rounded-xl border border-border bg-surface">
          <table className="w-full text-left text-sm">
            <thead className="sticky top-0 z-10 border-b border-border bg-surface-alt text-xs uppercase tracking-wide text-muted">
              <tr>
                <th className="px-4 py-3">Name</th>
                <th className="px-4 py-3">Phone</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Transactions</th>
                <th className="px-4 py-3">Joined</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {data.members.map((m) => (
                <tr key={m.id} className="hover:bg-surface-alt/60">
                  <td className="px-4 py-3 font-medium text-foreground">{m.memberName}</td>
                  <td className="px-4 py-3 text-muted">{m.phoneNumber || "—"}</td>
                  <td className="px-4 py-3">
                    <Badge tone={m.status === "ACTIVE" ? "active" : "inactive"}>{m.status}</Badge>
                  </td>
                  <td className="px-4 py-3 text-muted">{m._count.transactions}</td>
                  <td className="px-4 py-3 text-muted">{new Date(m.createdAt).toLocaleDateString("en-IN")}</td>
                  <td className="px-4 py-3 text-right">
                    <div className="flex justify-end gap-1">
                      <button
                        onClick={() => setViewingMemberId(m.id)}
                        className="rounded-md p-1.5 text-muted hover:bg-surface-alt hover:text-brand"
                        aria-label="View details"
                      >
                        <Eye size={15} />
                      </button>
                      <button
                        onClick={() => { setEditingMember(m); setFormOpen(true); }}
                        className="rounded-md p-1.5 text-muted hover:bg-surface-alt hover:text-brand"
                        aria-label="Edit member"
                      >
                        <Pencil size={15} />
                      </button>
                      <ConfirmDialog
                        title={m.status === "ACTIVE" ? "Deactivate member?" : "Activate member?"}
                        description={`This will ${m.status === "ACTIVE" ? "deactivate" : "activate"} ${m.memberName}.`}
                        confirmLabel={m.status === "ACTIVE" ? "Deactivate" : "Activate"}
                        destructive={m.status === "ACTIVE"}
                        onConfirm={() => handleToggleStatus(m)}
                        trigger={
                          <button
                            className="rounded-md p-1.5 text-muted hover:bg-surface-alt hover:text-expense"
                            aria-label="Toggle status"
                          >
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
      )}

      <MemberFormModal
        open={formOpen}
        member={editingMember}
        onClose={() => setFormOpen(false)}
        onSaved={() => { setFormOpen(false); mutate(); }}
      />

      <MemberDetailModal memberId={viewingMemberId} onClose={() => setViewingMemberId(null)} />
    </div>
  );
}

function MemberFormModal({
  open,
  member,
  onClose,
  onSaved,
}: {
  open: boolean;
  member: Member | null;
  onClose: () => void;
  onSaved: () => void;
}) {
  const [memberName, setMemberName] = useState(member?.memberName ?? "");
  const [phoneNumber, setPhoneNumber] = useState(member?.phoneNumber ?? "");
  const [description, setDescription] = useState(member?.description ?? "");
  const [saving, setSaving] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      if (member) {
        await postJson(`/api/admin/members/${member.id}`, { memberName, phoneNumber, description }, "PATCH");
        toast.success("Member updated");
      } else {
        await postJson("/api/admin/members", { memberName, phoneNumber, description });
        toast.success("Member added");
      }
      onSaved();
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "Failed to save member");
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal open={open} onClose={onClose} title={member ? "Edit Member" : "Add Member"} key={member?.id ?? "new"}>
      <form onSubmit={handleSubmit} className="flex flex-col gap-4">
        <div className="flex flex-col gap-1">
          <label className={labelClass}>Member Name *</label>
          <input required value={memberName} onChange={(e) => setMemberName(e.target.value)} className={inputClass} />
        </div>
        <div className="flex flex-col gap-1">
          <label className={labelClass}>Phone Number</label>
          <input value={phoneNumber} onChange={(e) => setPhoneNumber(e.target.value)} className={inputClass} />
        </div>
        <div className="flex flex-col gap-1">
          <label className={labelClass}>Description</label>
          <textarea value={description} onChange={(e) => setDescription(e.target.value)} className={inputClass} rows={3} />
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

function MemberDetailModal({ memberId, onClose }: { memberId: string | null; onClose: () => void }) {
  const { data, isLoading } = useSWR<MemberDetailResponse>(
    memberId ? `/api/admin/members/${memberId}` : null,
    fetcher
  );

  return (
    <Modal open={Boolean(memberId)} onClose={onClose} title={data?.member.memberName ?? "Member Details"} maxWidth="max-w-2xl">
      {isLoading && <LoadingState />}
      {data && (
        <div className="flex flex-col gap-4">
          <div className="grid grid-cols-3 gap-3">
            <div className="rounded-lg bg-surface-alt p-3 text-center">
              <p className="text-xs text-muted">Income</p>
              <p className="font-semibold text-income">{formatINR(data.summary.totalIncome)}</p>
            </div>
            <div className="rounded-lg bg-surface-alt p-3 text-center">
              <p className="text-xs text-muted">Expense</p>
              <p className="font-semibold text-expense">{formatINR(data.summary.totalExpense)}</p>
            </div>
            <div className="rounded-lg bg-surface-alt p-3 text-center">
              <p className="text-xs text-muted">Balance</p>
              <p className="font-semibold text-foreground">{formatINR(data.summary.balance)}</p>
            </div>
          </div>
          <div>
            <h4 className="mb-2 text-sm font-semibold text-foreground">Transaction History</h4>
            <TransactionTable transactions={data.member.transactions} />
          </div>
        </div>
      )}
    </Modal>
  );
}
