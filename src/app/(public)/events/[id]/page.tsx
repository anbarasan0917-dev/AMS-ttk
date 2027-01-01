import { notFound } from "next/navigation";
import Link from "next/link";
import { ChevronLeft } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { PublicTransactionsView } from "@/components/PublicTransactionsView";

export default async function PublicEventDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const event = await prisma.event.findUnique({ where: { id }, select: { id: true, eventName: true, description: true } });

  if (!event) {
    notFound();
  }

  return (
    <div className="flex flex-col gap-5">
      <div>
        <Link href="/events" className="mb-2 inline-flex items-center gap-1 text-sm text-muted hover:text-foreground">
          <ChevronLeft size={15} /> Back to Events
        </Link>
        <h1 className="text-2xl font-semibold text-foreground">{event.eventName}</h1>
        {event.description && <p className="text-sm text-muted">{event.description}</p>}
      </div>
      <PublicTransactionsView fixedEventId={event.id} />
    </div>
  );
}
