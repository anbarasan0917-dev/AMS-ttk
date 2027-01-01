import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { handleApiError } from "@/lib/apiHelpers";

export async function GET() {
  try {
    const events = await prisma.event.findMany({
      where: { status: "ACTIVE" },
      orderBy: { createdAt: "desc" },
      select: { id: true, eventName: true, description: true },
    });
    return NextResponse.json({ events });
  } catch (error) {
    return handleApiError(error);
  }
}
