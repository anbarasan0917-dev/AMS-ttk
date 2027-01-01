import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAdminSession } from "@/lib/session";
import { updateEventSchema } from "@/lib/validation";
import { handleApiError, KnownApiError } from "@/lib/apiHelpers";
import { recordAuditLog } from "@/lib/audit";

export async function GET(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    await requireAdminSession();
    const { id } = await params;

    const event = await prisma.event.findUnique({
      where: { id },
      include: { _count: { select: { transactions: true } } },
    });

    if (!event) {
      return NextResponse.json({ error: "Event not found" }, { status: 404 });
    }

    return NextResponse.json({ event });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function PATCH(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const session = await requireAdminSession();
    const { id } = await params;
    const body = await request.json();
    const data = updateEventSchema.parse(body);

    const existing = await prisma.event.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json({ error: "Event not found" }, { status: 404 });
    }

    if (data.eventName && data.eventName !== existing.eventName) {
      const duplicate = await prisma.event.findUnique({ where: { eventName: data.eventName } });
      if (duplicate) {
        throw new KnownApiError("An event with this name already exists", 409);
      }
    }

    const event = await prisma.event.update({
      where: { id },
      data: {
        ...(data.eventName !== undefined && { eventName: data.eventName }),
        ...(data.description !== undefined && { description: data.description || null }),
        ...(data.status !== undefined && { status: data.status }),
      },
    });

    await recordAuditLog({
      adminId: session.adminId!,
      action: "UPDATE",
      entityType: "Event",
      entityId: event.id,
      details: `Updated event "${event.eventName}"`,
    });

    return NextResponse.json({ event });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function DELETE(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const session = await requireAdminSession();
    const { id } = await params;

    const existing = await prisma.event.findUnique({
      where: { id },
      include: { _count: { select: { transactions: true } } },
    });
    if (!existing) {
      return NextResponse.json({ error: "Event not found" }, { status: 404 });
    }

    if (existing._count.transactions > 0) {
      throw new KnownApiError(
        "This event has existing transactions and cannot be deleted. Deactivate it instead.",
        409
      );
    }

    await prisma.event.delete({ where: { id } });

    await recordAuditLog({
      adminId: session.adminId!,
      action: "DELETE",
      entityType: "Event",
      entityId: id,
      details: `Deleted event "${existing.eventName}"`,
    });

    return NextResponse.json({ ok: true });
  } catch (error) {
    return handleApiError(error);
  }
}
