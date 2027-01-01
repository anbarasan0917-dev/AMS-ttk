"use client";

import { useState } from "react";
import useSWR from "swr";
import { fetcher } from "@/lib/fetcher";
import { formatINR } from "@/lib/money";
import { Modal } from "@/components/ui/Modal";
import { LoadingState, ErrorState } from "@/components/ui/States";
import { MemberAvatar } from "@/components/MemberAvatar";

interface MemberProfileResponse {
  member: { id: string; memberName: string; phoneNumber: string | null; profileImage: string | null };
  summary: { totalIncome: number; totalExpense: number; balance: number };
}

export function MemberProfileTrigger({
  memberId,
  memberName,
  profileImage,
  scope,
  avatarSize = 26,
  className = "",
}: {
  memberId: string;
  memberName: string;
  profileImage?: string | null;
  scope: "admin" | "public";
  avatarSize?: number;
  className?: string;
}) {
  const [open, setOpen] = useState(false);
  const { data, error, isLoading } = useSWR<MemberProfileResponse>(
    open ? `/api/${scope}/members/${memberId}` : null,
    fetcher
  );

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className={`flex items-center gap-2 text-left hover:underline ${className}`}
      >
        <MemberAvatar src={profileImage} size={avatarSize} />
        <span>{memberName}</span>
      </button>

      <Modal open={open} onClose={() => setOpen(false)} title="Member Details">
        {isLoading && <LoadingState />}
        {error && <ErrorState description="Could not load member details." />}
        {data && (
          <div className="flex flex-col gap-4">
            <div className="flex items-center gap-3">
              <MemberAvatar src={data.member.profileImage} size={56} />
              <div>
                <p className="font-medium text-foreground">{data.member.memberName}</p>
                <p className="text-xs text-muted">{data.member.phoneNumber || "No phone number"}</p>
              </div>
            </div>
            <div className="grid grid-cols-3 gap-3">
              <div className="rounded-lg bg-surface-alt p-3 text-center">
                <p className="text-xs text-muted">Credit</p>
                <p className="font-semibold text-income">{formatINR(data.summary.totalIncome)}</p>
              </div>
              <div className="rounded-lg bg-surface-alt p-3 text-center">
                <p className="text-xs text-muted">Debit</p>
                <p className="font-semibold text-expense">{formatINR(data.summary.totalExpense)}</p>
              </div>
              <div className="rounded-lg bg-surface-alt p-3 text-center">
                <p className="text-xs text-muted">Balance</p>
                <p className="font-semibold text-foreground">{formatINR(data.summary.balance)}</p>
              </div>
            </div>
          </div>
        )}
      </Modal>
    </>
  );
}
