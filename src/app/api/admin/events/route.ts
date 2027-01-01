import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAdminSession } from "@/lib/session";
import { createEventSchema } from "@/lib/validation";
import { handleApiError, KnownApiError } from "@/lib/apiHelpers";
import { recordAuditLog } from "@/lib/audit";

export async function GET() {
  try {
    await requireAdminSession();

    const events = await prisma.event.findMany({
      orderBy: { createdAt: "desc" },
      include: { _count: { select: { transactions: true } } },
    });

    return NextResponse.json({ events });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(request: NextRequest) {
  try {
    const session = await requireAdminSession();
    const body = await request.json();
    const data = createEventSchema.parse(body);

    const existing = await prisma.event.findUnique({ where: { eventName: data.eventName } });
    if (existing) {
      throw new KnownApiError("An event with this name already exists", 409);
    }

    const event = await prisma.event.create({
      data: { eventName: data.eventName, description: data.description || null },
    });

    await recordAuditLog({
      adminId: session.adminId!,
      action: "CREATE",
      entityType: "Event",
      entityId: event.id,
      details: `Created event "${event.eventName}"`,
    });

    return NextResponse.json({ event }, { status: 201 });
  } catch (error) {
    return handleApiError(error);
  }
}
