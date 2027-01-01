import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { AdminTransactionsView } from "@/components/admin/AdminTransactionsView";

export default async function AdminEventDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const event = await prisma.event.findUnique({ where: { id }, select: { id: true, eventName: true } });

  if (!event) {
    notFound();
  }

  return <AdminTransactionsView fixedEventId={event.id} title={event.eventName} />;
}
