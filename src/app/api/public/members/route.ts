import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { handleApiError } from "@/lib/apiHelpers";

export async function GET() {
  try {
    const members = await prisma.member.findMany({
      where: { status: "ACTIVE" },
      orderBy: { memberName: "asc" },
      select: { id: true, memberName: true },
    });
    return NextResponse.json({ members });
  } catch (error) {
    return handleApiError(error);
  }
}
