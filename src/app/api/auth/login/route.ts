import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/session";
import { loginSchema } from "@/lib/validation";
import { handleApiError } from "@/lib/apiHelpers";
import { checkRateLimit, clearRateLimit } from "@/lib/rateLimit";
import { recordAuditLog } from "@/lib/audit";

function getClientKey(request: NextRequest): string {
  const forwarded = request.headers.get("x-forwarded-for");
  return forwarded?.split(",")[0]?.trim() ?? "unknown";
}

export async function POST(request: NextRequest) {
  try {
    const clientKey = getClientKey(request);
    const rate = checkRateLimit(`login:${clientKey}`);
    if (!rate.allowed) {
      return NextResponse.json(
        { error: "Too many login attempts. Please try again later." },
        { status: 429 }
      );
    }

    const body = await request.json();
    const { username, password } = loginSchema.parse(body);

    const admin = await prisma.admin.findUnique({ where: { username } });
    if (!admin) {
      return NextResponse.json({ error: "Invalid username or password" }, { status: 401 });
    }

    const passwordMatches = await bcrypt.compare(password, admin.passwordHash);
    if (!passwordMatches) {
      return NextResponse.json({ error: "Invalid username or password" }, { status: 401 });
    }

    clearRateLimit(`login:${clientKey}`);

    const session = await getSession();
    session.adminId = admin.id;
    session.username = admin.username;
    session.role = admin.role;
    await session.save();

    await recordAuditLog({
      adminId: admin.id,
      action: "LOGIN",
      entityType: "Admin",
      entityId: admin.id,
    });

    return NextResponse.json({ username: admin.username });
  } catch (error) {
    return handleApiError(error);
  }
}
