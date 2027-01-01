"use client";

import { useState } from "react";
import useSWR from "swr";
import { toast } from "sonner";
import { Plus, Pencil, Power, Eye } from "lucide-react";
import Link from "next/link";
import { fetcher, postJson, ApiError } from "@/lib/fetcher";
import { Badge } from "@/components/ui/Badge";
import { Modal } from "@/components/ui/Modal";
import { LoadingState, ErrorState, EmptyState } from "@/components/ui/States";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { inputClass, labelClass, primaryButtonClass, secondaryButtonClass } from "@/components/ui/formStyles";

interface Event {
  id: string;
  eventName: string;
  description: string | null;
  status: "ACTIVE" | "INACTIVE";
  createdAt: string;
  _count: { transactions: number };
}

export default function AdminEventsPage() {
  const [formOpen, setFormOpen] = useState(false);
  const [editingEvent, setEditingEvent] = useState<Event | null>(null);

  const { data, error, isLoading, mutate } = useSWR<{ events: Event[] }>("/api/admin/events", fetcher);

  async function handleToggleStatus(event: Event) {
    try {
      await postJson(`/api/admin/events/${event.id}`, {
        status: event.status === "ACTIVE" ? "INACTIVE" : "ACTIVE",
      }, "PATCH");
      toast.success("Event updated");
      mutate();
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "Failed to update event");
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold text-foreground">Events</h1>
          <p className="text-sm text-muted">Manage events and view their linked transactions.</p>
        </div>
        <button onClick={() => { setEditingEvent(null); setFormOpen(true); }} className={primaryButtonClass}>
          <Plus size={16} /> Add Event
        </button>
      </div>

      {isLoading && <LoadingState />}
      {error && <ErrorState description="Could not load events." />}
      {data && data.events.length === 0 && (
        <EmptyState title="No events yet" description="Add an event to get started." />
      )}

      {data && data.events.length > 0 && (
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
              {data.events.map((ev) => (
                <tr key={ev.id} className="hover:bg-surface-alt/60">
                  <td className="px-4 py-3 font-medium text-foreground">{ev.eventName}</td>
                  <td className="px-4 py-3">
                    <Badge tone={ev.status === "ACTIVE" ? "active" : "inactive"}>{ev.status}</Badge>
                  </td>
                  <td className="px-4 py-3 text-muted">{ev._count.transactions}</td>
                  <td className="px-4 py-3 text-right">
                    <div className="flex justify-end gap-1">
                      <Link
                        href={`/admin/events/${ev.id}`}
                        className="rounded-md p-1.5 text-muted hover:bg-surface-alt hover:text-brand"
                        aria-label="View transactions"
                        title="View transactions"
                      >
                        <Eye size={15} />
                      </Link>
                      <button
                        onClick={() => { setEditingEvent(ev); setFormOpen(true); }}
                        className="rounded-md p-1.5 text-muted hover:bg-surface-alt hover:text-brand"
                        aria-label="Edit event"
                      >
                        <Pencil size={15} />
                      </button>
                      <ConfirmDialog
                        title={ev.status === "ACTIVE" ? "Deactivate event?" : "Activate event?"}
                        description={`This will ${ev.status === "ACTIVE" ? "deactivate" : "activate"} "${ev.eventName}".`}
                        confirmLabel={ev.status === "ACTIVE" ? "Deactivate" : "Activate"}
                        destructive={ev.status === "ACTIVE"}
                        onConfirm={() => handleToggleStatus(ev)}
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
      )}

      <EventFormModal
        key={editingEvent?.id ?? "new"}
        open={formOpen}
        event={editingEvent}
        onClose={() => setFormOpen(false)}
        onSaved={() => { setFormOpen(false); mutate(); }}
      />
    </div>
  );
}

function EventFormModal({
  open,
  event,
  onClose,
  onSaved,
}: {
  open: boolean;
  event: Event | null;
  onClose: () => void;
  onSaved: () => void;
}) {
  const [eventName, setEventName] = useState(event?.eventName ?? "");
  const [description, setDescription] = useState(event?.description ?? "");
  const [saving, setSaving] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      if (event) {
        await postJson(`/api/admin/events/${event.id}`, { eventName, description }, "PATCH");
        toast.success("Event updated");
      } else {
        await postJson("/api/admin/events", { eventName, description });
        toast.success("Event added");
      }
      onSaved();
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "Failed to save event");
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal open={open} onClose={onClose} title={event ? "Edit Event" : "Add Event"}>
      <form onSubmit={handleSubmit} className="flex flex-col gap-4">
        <div className="flex flex-col gap-1">
          <label className={labelClass}>Event Name *</label>
          <input required value={eventName} onChange={(e) => setEventName(e.target.value)} className={inputClass} />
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
