"use client";

import { useState } from "react";
import useSWR from "swr";
import { fetcher } from "@/lib/fetcher";
import { LoadingState, ErrorState, EmptyState } from "@/components/ui/States";
import { Badge } from "@/components/ui/Badge";

interface AuditLog {
  id: string;
  action: string;
  entityType: string;
  entityId: string | null;
  details: string | null;
  createdAt: string;
  admin: { username: string } | null;
}

interface AuditLogsResponse {
  logs: AuditLog[];
  total: number;
  page: number;
  pageSize: number;
}

const ACTION_TONE: Record<string, "income" | "expense" | "default"> = {
  CREATE: "income",
  UPDATE: "default",
  DELETE: "expense",
  LOGIN: "default",
  LOGOUT: "default",
};

export default function AuditLogsPage() {
  const [page, setPage] = useState(1);
  const { data, error, isLoading } = useSWR<AuditLogsResponse>(
    `/api/admin/audit-logs?page=${page}&pageSize=50`,
    fetcher
  );

  const totalPages = data ? Math.max(1, Math.ceil(data.total / data.pageSize)) : 1;

  return (
    <div className="flex flex-col gap-5">
      <div>
        <h1 className="text-2xl font-semibold text-foreground">Activity History</h1>
        <p className="text-sm text-muted">Audit trail of all administrative actions.</p>
      </div>

      {isLoading && <LoadingState />}
      {error && <ErrorState description="Could not load activity history." />}
      {data && data.logs.length === 0 && <EmptyState title="No activity recorded yet" />}

      {data && data.logs.length > 0 && (
        <>
          <div className="max-h-[60vh] overflow-auto rounded-xl border border-border bg-surface">
            <table className="w-full text-left text-sm">
              <thead className="sticky top-0 z-10 border-b border-border bg-surface-alt text-xs uppercase tracking-wide text-muted">
                <tr>
                  <th className="px-4 py-3">Date & Time</th>
                  <th className="px-4 py-3">Admin</th>
                  <th className="px-4 py-3">Action</th>
                  <th className="px-4 py-3">Entity</th>
                  <th className="px-4 py-3">Details</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {data.logs.map((log) => (
                  <tr key={log.id}>
                    <td className="whitespace-nowrap px-4 py-3 text-muted">
                      {new Date(log.createdAt).toLocaleString("en-IN")}
                    </td>
                    <td className="px-4 py-3 font-medium text-foreground">{log.admin?.username ?? "—"}</td>
                    <td className="px-4 py-3">
                      <Badge tone={ACTION_TONE[log.action] ?? "default"}>{log.action}</Badge>
                    </td>
                    <td className="px-4 py-3 text-muted">{log.entityType}</td>
                    <td className="px-4 py-3 text-muted">{log.details || "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {totalPages > 1 && (
            <div className="flex items-center justify-between text-sm text-muted">
              <span>Page {data.page} of {totalPages} &middot; {data.total} entries</span>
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
    </div>
  );
}
