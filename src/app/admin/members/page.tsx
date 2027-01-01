"use client";

import { useRef, useState } from "react";
import useSWR from "swr";
import { toast } from "sonner";
import { Plus, Search, Pencil, Eye, Power, UserCircle, Camera, Trash2 } from "lucide-react";
import { fetcher, postForm, postJson, ApiError } from "@/lib/fetcher";
import { formatINR } from "@/lib/money";
import { Badge } from "@/components/ui/Badge";
import { Modal } from "@/components/ui/Modal";
import { LoadingState, ErrorState, EmptyState } from "@/components/ui/States";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { inputClass, labelClass, primaryButtonClass, secondaryButtonClass } from "@/components/ui/formStyles";
import { TransactionTable, type TransactionRow } from "@/components/TransactionTable";

const ACCEPTED_TYPES = ["image/jpeg", "image/png", "image/webp"];
const MAX_SIZE_BYTES = 5 * 1024 * 1024;

interface Member {
  id: string;
  memberName: string;
  phoneNumber: string | null;
  description: string | null;
  profileImage: string | null;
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

interface CategoriesResponse {
  categories: { id: string; categoryName: string; categoryType: string; status: string }[];
}

export default function AdminMembersPage() {
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [formOpen, setFormOpen] = useState(false);
  const [editingMember, setEditingMember] = useState<Member | null>(null);
  const [viewingMemberId, setViewingMemberId] = useState<string | null>(null);
  const [addIncomeMember, setAddIncomeMember] = useState<Member | null>(null);

  const params = new URLSearchParams();
  if (search) params.set("search", search);
  if (statusFilter) params.set("status", statusFilter);

  const { data, error, isLoading, mutate } = useSWR<MembersResponse>(
    `/api/admin/members?${params.toString()}`,
    fetcher
  );

  const { data: categoriesData } = useSWR<CategoriesResponse>("/api/admin/categories", fetcher);
  const incomeCategories = categoriesData?.categories.filter((c) => c.categoryType === "INCOME") ?? [];

  async function handleToggleStatus(member: Member) {
    try {
      const formData = new FormData();
      formData.append("status", member.status === "ACTIVE" ? "INACTIVE" : "ACTIVE");
      await postForm(`/api/admin/members/${member.id}`, formData, "PATCH");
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

      <div className="flex flex-nowrap items-center gap-3 overflow-x-auto rounded-xl border border-border bg-surface p-4">
        <div className="relative min-w-45 flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted" size={16} />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search members..."
            aria-label="Search members"
            className={`${inputClass} pl-9`}
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          aria-label="Status"
          className={`${inputClass} w-auto shrink-0`}
        >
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
                  <td className="px-4 py-3 font-medium text-foreground">
                    <div className="flex items-center gap-2.5">
                      <span className="flex h-8 w-8 shrink-0 items-center justify-center overflow-hidden rounded-full bg-surface-alt text-muted">
                        {m.profileImage ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img src={m.profileImage} alt="" className="h-full w-full object-cover" />
                        ) : (
                          <UserCircle size={18} />
                        )}
                      </span>
                      {m.memberName}
                    </div>
                  </td>
                  <td className="px-4 py-3 text-muted">{m.phoneNumber || "—"}</td>
                  <td className="px-4 py-3">
                    <Badge tone={m.status === "ACTIVE" ? "active" : "inactive"}>{m.status}</Badge>
                  </td>
                  <td className="px-4 py-3 text-muted">{m._count.transactions}</td>
                  <td className="px-4 py-3 text-muted">{new Date(m.createdAt).toLocaleDateString("en-IN")}</td>
                  <td className="px-4 py-3 text-right">
                    <div className="flex justify-end gap-1">
                      <button
                        onClick={() => setAddIncomeMember(m)}
                        className="rounded-md p-1.5 text-muted hover:bg-income/10 hover:text-income"
                        aria-label="Add income"
                        title="Add income"
                      >
                        <Plus size={15} />
                      </button>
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
        key={editingMember?.id ?? "new"}
        open={formOpen}
        member={editingMember}
        onClose={() => setFormOpen(false)}
        onSaved={() => { setFormOpen(false); mutate(); }}
      />

      <MemberDetailModal memberId={viewingMemberId} onClose={() => setViewingMemberId(null)} />

      <AddIncomeModal
        key={addIncomeMember?.id ?? "none"}
        member={addIncomeMember}
        categories={incomeCategories}
        onClose={() => setAddIncomeMember(null)}
        onSaved={() => { setAddIncomeMember(null); mutate(); }}
      />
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
  const [file, setFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [removePhoto, setRemovePhoto] = useState(false);
  const [saving, setSaving] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const selected = e.target.files?.[0] ?? null;
    if (selected) {
      if (!ACCEPTED_TYPES.includes(selected.type)) {
        toast.error("Only JPEG, PNG or WebP images are allowed");
        return;
      }
      if (selected.size > MAX_SIZE_BYTES) {
        toast.error("Image must be 5MB or smaller");
        return;
      }
    }
    setFile(selected);
    setPreviewUrl(selected ? URL.createObjectURL(selected) : null);
    setRemovePhoto(false);
  }

  function handleRemovePhoto() {
    setFile(null);
    setPreviewUrl(null);
    setRemovePhoto(true);
    if (fileInputRef.current) fileInputRef.current.value = "";
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const formData = new FormData();
      formData.append("memberName", memberName);
      formData.append("phoneNumber", phoneNumber);
      formData.append("description", description);
      if (file) formData.append("file", file);
      if (removePhoto) formData.append("removePhoto", "true");

      if (member) {
        await postForm(`/api/admin/members/${member.id}`, formData, "PATCH");
        toast.success("Member updated");
      } else {
        await postForm("/api/admin/members", formData);
        toast.success("Member added");
      }
      onSaved();
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "Failed to save member");
    } finally {
      setSaving(false);
    }
  }

  const displayImage = previewUrl ?? (removePhoto ? null : member?.profileImage ?? null);

  return (
    <Modal open={open} onClose={onClose} title={member ? "Edit Member" : "Add Member"}>
      <form onSubmit={handleSubmit} className="flex flex-col gap-4">
        <div className="flex items-center gap-4">
          <span className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-full border border-border bg-surface-alt text-muted">
            {displayImage ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={displayImage} alt="" className="h-full w-full object-cover" />
            ) : (
              <UserCircle size={32} />
            )}
          </span>
          <div className="flex flex-col gap-1.5">
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex items-center gap-1.5 rounded-lg border border-border px-2.5 py-1.5 text-xs font-medium text-foreground transition hover:bg-surface-alt"
              >
                <Camera size={13} /> {displayImage ? "Change photo" : "Add photo"}
              </button>
              {displayImage && (
                <button
                  type="button"
                  onClick={handleRemovePhoto}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-border px-2.5 py-1.5 text-xs font-medium text-expense transition hover:bg-expense/10"
                >
                  <Trash2 size={13} /> Remove
                </button>
              )}
            </div>
            <p className="text-xs text-muted">JPEG, PNG or WebP, up to 5MB.</p>
          </div>
          <input
            ref={fileInputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            onChange={handleFileChange}
            className="hidden"
          />
        </div>
        <div className="flex flex-col gap-1">
          <label className={labelClass}>Member Name *</label>
          <input required value={memberName} onChange={(e) => setMemberName(e.target.value)} className={inputClass} />
        </div>
        <div className="flex flex-col gap-1">
          <label className={labelClass}>Phone Number</label>
          <input
            value={phoneNumber}
            onChange={(e) => setPhoneNumber(e.target.value.replace(/\D/g, "").slice(0, 10))}
            inputMode="numeric"
            maxLength={10}
            placeholder="10-digit mobile number"
            className={inputClass}
          />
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
          <div className="flex items-center gap-3">
            <span className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-full bg-surface-alt text-muted">
              {data.member.profileImage ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={data.member.profileImage} alt="" className="h-full w-full object-cover" />
              ) : (
                <UserCircle size={26} />
              )}
            </span>
            <div>
              <p className="font-medium text-foreground">{data.member.memberName}</p>
              <p className="text-xs text-muted">{data.member.phoneNumber || "No phone number"}</p>
            </div>
          </div>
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

function toDateInputValue(date: Date): string {
  return date.toISOString().slice(0, 10);
}

function AddIncomeModal({
  member,
  categories,
  onClose,
  onSaved,
}: {
  member: Member | null;
  categories: { id: string; categoryName: string }[];
  onClose: () => void;
  onSaved: () => void;
}) {
  const [categoryId, setCategoryId] = useState("");
  const [amount, setAmount] = useState("");
  const [description, setDescription] = useState("");
  const [transactionDate, setTransactionDate] = useState(toDateInputValue(new Date()));
  const [saving, setSaving] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!member) return;
    setSaving(true);
    try {
      await postJson("/api/admin/transactions", {
        transactionType: "INCOME",
        memberId: member.id,
        categoryId,
        amount: Number(amount),
        description,
        transactionDate,
      });
      toast.success(`Income added for ${member.memberName}`);
      onSaved();
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "Failed to add income");
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal open={Boolean(member)} onClose={onClose} title={`Add Income${member ? ` for ${member.memberName}` : ""}`}>
      <form onSubmit={handleSubmit} className="flex flex-col gap-4">
        <div className="flex flex-col gap-1">
          <label className={labelClass}>Category *</label>
          <select required value={categoryId} onChange={(e) => setCategoryId(e.target.value)} className={inputClass}>
            <option value="">Select category</option>
            {categories.map((c) => <option key={c.id} value={c.id}>{c.categoryName}</option>)}
          </select>
        </div>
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
            {saving ? "Saving..." : "Add Income"}
          </button>
        </div>
      </form>
    </Modal>
  );
}
