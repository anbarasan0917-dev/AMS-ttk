"use client";

import { useState } from "react";
import useSWR from "swr";
import { Search } from "lucide-react";
import { fetcher } from "@/lib/fetcher";
import { TransactionTable, type TransactionRow } from "@/components/TransactionTable";
import { LoadingState, ErrorState } from "@/components/ui/States";

interface MembersResponse {
  members: { id: string; memberName: string }[];
}

interface EventsResponse {
  events: { id: string; eventName: string }[];
}

interface TransactionsResponse {
  transactions: TransactionRow[];
  total: number;
  page: number;
  pageSize: number;
}

export function PublicTransactionsView({ fixedEventId }: { fixedEventId?: string }) {
  const [search, setSearch] = useState("");
  const [type, setType] = useState("");
  const [memberId, setMemberId] = useState("");
  const [eventId, setEventId] = useState("");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [page, setPage] = useState(1);

  const { data: membersData } = useSWR<MembersResponse>("/api/public/members", fetcher);
  const { data: eventsData } = useSWR<EventsResponse>(fixedEventId ? null : "/api/public/events", fetcher);

  const params = new URLSearchParams({ page: String(page), pageSize: "20" });
  if (search) params.set("search", search);
  if (type) params.set("type", type);
  if (memberId) params.set("memberId", memberId);
  if (fixedEventId) params.set("eventId", fixedEventId);
  else if (eventId) params.set("eventId", eventId);
  if (from) params.set("from", from);
  if (to) params.set("to", to);

  const { data, error, isLoading } = useSWR<TransactionsResponse>(
    `/api/public/transactions?${params.toString()}`,
    fetcher
  );

  const totalPages = data ? Math.max(1, Math.ceil(data.total / data.pageSize)) : 1;

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-center gap-3 rounded-xl border border-border bg-surface p-4">
        <div className="relative w-36 shrink-0">
          <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted" size={16} />
          <input
            value={search}
            onChange={(e) => { setSearch(e.target.value); setPage(1); }}
            placeholder="Search..."
            aria-label="Search"
            className="w-full rounded-lg border border-border bg-surface py-2 pl-9 pr-3 text-sm"
          />
        </div>
        <select
          aria-label="Type"
          value={type}
          onChange={(e) => { setType(e.target.value); setPage(1); }}
          className="w-32 shrink-0 rounded-lg border border-border bg-surface px-3 py-2 text-sm"
        >
          <option value="">All types</option>
          <option value="INCOME">Income</option>
          <option value="EXPENSE">Expense</option>
        </select>
        <select
          aria-label="Member"
          value={memberId}
          onChange={(e) => { setMemberId(e.target.value); setPage(1); }}
          className="w-36 shrink-0 rounded-lg border border-border bg-surface px-3 py-2 text-sm"
        >
          <option value="">All members</option>
          {membersData?.members.map((m) => (
            <option key={m.id} value={m.id}>{m.memberName}</option>
          ))}
        </select>
        {!fixedEventId && (
          <select
            aria-label="Event"
            value={eventId}
            onChange={(e) => { setEventId(e.target.value); setPage(1); }}
            className="w-36 shrink-0 rounded-lg border border-border bg-surface px-3 py-2 text-sm"
          >
            <option value="">All events</option>
            {eventsData?.events.map((ev) => (
              <option key={ev.id} value={ev.id}>{ev.eventName}</option>
            ))}
          </select>
        )}
        <div className="flex shrink-0 items-center gap-1.5">
          <input
            type="date"
            aria-label="From date"
            value={from}
            onChange={(e) => { setFrom(e.target.value); setPage(1); }}
            className="w-36 rounded-lg border border-border bg-surface px-3 py-2 text-sm"
          />
          <span className="text-sm text-muted">to</span>
          <input
            type="date"
            aria-label="To date"
            value={to}
            onChange={(e) => { setTo(e.target.value); setPage(1); }}
            className="w-36 rounded-lg border border-border bg-surface px-3 py-2 text-sm"
          />
        </div>
        {(search || type || memberId || (!fixedEventId && eventId) || from || to) && (
          <button
            onClick={() => { setSearch(""); setType(""); setMemberId(""); setEventId(""); setFrom(""); setTo(""); setPage(1); }}
            className="shrink-0 rounded-lg border border-border px-3 py-2 text-sm text-muted hover:bg-surface-alt"
          >
            Clear filters
          </button>
        )}
      </div>

      {isLoading && <LoadingState label="Loading transactions..." />}
      {error && <ErrorState description="Could not load transactions. Please try again." />}

      {data && (
        <>
          <TransactionTable transactions={data.transactions} memberLinkScope="public" />
          {totalPages > 1 && (
            <div className="flex items-center justify-between text-sm text-muted">
              <span>
                Page {data.page} of {totalPages} &middot; {data.total} transactions
              </span>
              <div className="flex gap-2">
                <button
                  disabled={page <= 1}
                  onClick={() => setPage((p) => p - 1)}
                  className="rounded-lg border border-border px-3 py-1.5 disabled:opacity-40"
                >
                  Previous
                </button>
                <button
                  disabled={page >= totalPages}
                  onClick={() => setPage((p) => p + 1)}
                  className="rounded-lg border border-border px-3 py-1.5 disabled:opacity-40"
                >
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
