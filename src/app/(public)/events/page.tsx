"use client";

import Link from "next/link";
import useSWR from "swr";
import { PartyPopper } from "lucide-react";
import { fetcher } from "@/lib/fetcher";
import { LoadingState, ErrorState, EmptyState } from "@/components/ui/States";

interface EventsResponse {
  events: { id: string; eventName: string; description: string | null }[];
}

export default function PublicEventsPage() {
  const { data, error, isLoading } = useSWR<EventsResponse>("/api/public/events", fetcher);

  return (
    <div className="flex flex-col gap-5">
      <div>
        <h1 className="text-2xl font-semibold text-foreground">Events</h1>
        <p className="text-sm text-muted">Pick an event to see its income and expense transactions.</p>
      </div>

      {isLoading && <LoadingState label="Loading events..." />}
      {error && <ErrorState description="Could not load events. Please try again." />}
      {data && data.events.length === 0 && (
        <EmptyState title="No events yet" description="Check back once an event has been added." />
      )}

      {data && data.events.length > 0 && (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {data.events.map((ev) => (
            <Link
              key={ev.id}
              href={`/events/${ev.id}`}
              className="group flex flex-col gap-3 rounded-xl border border-border bg-surface p-5 transition hover:border-brand hover:shadow-md"
            >
              <span className="flex h-11 w-11 items-center justify-center rounded-lg bg-brand/10 text-brand">
                <PartyPopper size={20} />
              </span>
              <div>
                <h2 className="text-lg font-semibold text-foreground group-hover:text-brand">{ev.eventName}</h2>
                {ev.description && <p className="mt-1 text-sm text-muted">{ev.description}</p>}
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
