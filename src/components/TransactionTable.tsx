import { ArrowDownCircle, ArrowUpCircle, Pencil, Trash2 } from "lucide-react";
import { formatINR } from "@/lib/money";
import { Badge } from "@/components/ui/Badge";
import { EmptyState } from "@/components/ui/States";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { MemberAvatar } from "@/components/MemberAvatar";
import { MemberProfileTrigger } from "@/components/MemberProfileTrigger";

export interface TransactionRow {
  id: string;
  transactionNumber: string;
  transactionType: "INCOME" | "EXPENSE";
  amount: number;
  description: string | null;
  transactionDate: string | Date;
  member: { id: string; memberName: string; profileImage?: string | null; phoneNumber?: string | null } | null;
  category: { id: string; categoryName: string };
  event?: { id: string; eventName: string } | null;
}

interface TransactionTableProps {
  transactions: TransactionRow[];
  onEdit?: (transaction: TransactionRow) => void;
  onDelete?: (transaction: TransactionRow) => Promise<void> | void;
  /** When set, the member's name/avatar becomes clickable and opens a details popup via the given API scope. */
  memberLinkScope?: "admin" | "public";
}

function MemberCell({
  member,
  memberLinkScope,
  avatarSize = 24,
}: {
  member: TransactionRow["member"];
  memberLinkScope?: "admin" | "public";
  avatarSize?: number;
}) {
  if (!member) return <>General</>;
  if (memberLinkScope) {
    return (
      <MemberProfileTrigger
        memberId={member.id}
        memberName={member.memberName}
        profileImage={member.profileImage}
        scope={memberLinkScope}
        avatarSize={avatarSize}
      />
    );
  }
  return (
    <span className="flex items-center gap-2">
      <MemberAvatar src={member.profileImage} size={avatarSize} />
      {member.memberName}
    </span>
  );
}

export function TransactionTable({ transactions, onEdit, onDelete, memberLinkScope }: TransactionTableProps) {
  if (transactions.length === 0) {
    return <EmptyState title="No transactions found" description="Try adjusting your filters." />;
  }

  const showActions = Boolean(onEdit || onDelete);

  return (
    <>
      {/* Desktop table */}
      <div className="hidden max-h-[60vh] overflow-auto rounded-xl border border-border bg-surface md:block">
        <table className="w-full text-left text-sm">
          <thead className="sticky top-0 z-10 border-b border-border bg-surface-alt text-xs uppercase tracking-wide text-muted">
            <tr>
              <th className="px-4 py-3">Date</th>
              <th className="px-4 py-3">Txn No.</th>
              <th className="px-4 py-3">Type</th>
              <th className="px-4 py-3">Member / Source</th>
              <th className="px-4 py-3">Category</th>
              <th className="px-4 py-3">Description</th>
              <th className="px-4 py-3 text-right">Amount</th>
              {showActions && <th className="px-4 py-3 text-right">Actions</th>}
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {transactions.map((t) => (
              <tr key={t.id} className="hover:bg-surface-alt/60">
                <td className="whitespace-nowrap px-4 py-3 text-muted">
                  {new Date(t.transactionDate).toLocaleDateString("en-IN")}
                </td>
                <td className="whitespace-nowrap px-4 py-3 font-mono text-xs text-muted">{t.transactionNumber}</td>
                <td className="whitespace-nowrap px-4 py-3">
                  <Badge tone={t.transactionType === "INCOME" ? "income" : "expense"}>
                    {t.transactionType === "INCOME" ? <ArrowUpCircle size={12} /> : <ArrowDownCircle size={12} />}
                    {t.transactionType === "INCOME" ? "Income" : "Expense"}
                  </Badge>
                </td>
                <td className="px-4 py-3">
                  <MemberCell member={t.member} memberLinkScope={memberLinkScope} />
                </td>
                <td className="px-4 py-3">{t.category.categoryName}</td>
                <td className="max-w-[220px] truncate px-4 py-3 text-muted">{t.description || "—"}</td>
                <td
                  className={`whitespace-nowrap px-4 py-3 text-right font-semibold ${
                    t.transactionType === "INCOME" ? "text-income" : "text-expense"
                  }`}
                >
                  {t.transactionType === "INCOME" ? "+" : "-"}
                  {formatINR(t.amount)}
                </td>
                {showActions && (
                  <td className="whitespace-nowrap px-4 py-3 text-right">
                    <div className="flex justify-end gap-1">
                      {onEdit && (
                        <button
                          onClick={() => onEdit(t)}
                          className="rounded-md p-1.5 text-muted hover:bg-surface-alt hover:text-brand"
                          aria-label="Edit transaction"
                        >
                          <Pencil size={14} />
                        </button>
                      )}
                      {onDelete && (
                        <ConfirmDialog
                          title="Delete transaction?"
                          description={`This will permanently remove ${t.transactionNumber}. This action cannot be undone.`}
                          confirmLabel="Delete"
                          onConfirm={() => onDelete(t)}
                          trigger={
                            <button
                              className="rounded-md p-1.5 text-muted hover:bg-expense/10 hover:text-expense"
                              aria-label="Delete transaction"
                            >
                              <Trash2 size={14} />
                            </button>
                          }
                        />
                      )}
                    </div>
                  </td>
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Mobile cards */}
      <div className="flex flex-col gap-3 md:hidden">
        {transactions.map((t) => (
          <div key={t.id} className="rounded-xl border border-border bg-surface p-4">
            <div className="flex items-center justify-between">
              <Badge tone={t.transactionType === "INCOME" ? "income" : "expense"}>
                {t.transactionType === "INCOME" ? <ArrowUpCircle size={12} /> : <ArrowDownCircle size={12} />}
                {t.transactionType === "INCOME" ? "Income" : "Expense"}
              </Badge>
              <span className={`font-semibold ${t.transactionType === "INCOME" ? "text-income" : "text-expense"}`}>
                {t.transactionType === "INCOME" ? "+" : "-"}
                {formatINR(t.amount)}
              </span>
            </div>
            <div className="mt-2 text-sm text-foreground">{t.category.categoryName}</div>
            <div className="mt-1 text-xs text-muted">
              <MemberCell member={t.member} memberLinkScope={memberLinkScope} avatarSize={20} />
            </div>
            {t.description && <div className="mt-1 text-xs text-muted">{t.description}</div>}
            <div className="mt-2 flex items-center justify-between text-xs text-muted">
              <span>{new Date(t.transactionDate).toLocaleDateString("en-IN")}</span>
              <span className="font-mono">{t.transactionNumber}</span>
            </div>
            {showActions && (
              <div className="mt-3 flex justify-end gap-2 border-t border-border pt-2">
                {onEdit && (
                  <button
                    onClick={() => onEdit(t)}
                    className="flex items-center gap-1 rounded-md px-2 py-1 text-xs font-medium text-brand hover:bg-brand/10"
                  >
                    <Pencil size={13} /> Edit
                  </button>
                )}
                {onDelete && (
                  <ConfirmDialog
                    title="Delete transaction?"
                    description={`This will permanently remove ${t.transactionNumber}. This action cannot be undone.`}
                    confirmLabel="Delete"
                    onConfirm={() => onDelete(t)}
                    trigger={
                      <button className="flex items-center gap-1 rounded-md px-2 py-1 text-xs font-medium text-expense hover:bg-expense/10">
                        <Trash2 size={13} /> Delete
                      </button>
                    }
                  />
                )}
              </div>
            )}
          </div>
        ))}
      </div>
    </>
  );
}
