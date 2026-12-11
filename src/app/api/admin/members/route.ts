import { NextRequest, NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import crypto from "crypto";
import { prisma } from "@/lib/prisma";
import { requireAdminSession } from "@/lib/session";
import { createMemberSchema } from "@/lib/validation";
import { handleApiError, KnownApiError } from "@/lib/apiHelpers";
import { recordAuditLog } from "@/lib/audit";
import { ALLOWED_IMAGE_MIME_TO_EXT, matchesImageSignature } from "@/lib/imageUpload";
import { uploadImage } from "@/lib/blobStorage";

const MAX_SIZE = Number(process.env.MAX_UPLOAD_SIZE_BYTES ?? 5 * 1024 * 1024);

function formString(value: FormDataEntryValue | null): string | undefined {
  return typeof value === "string" ? value : undefined;
}

export async function GET(request: NextRequest) {
  try {
    await requireAdminSession();

    const { searchParams } = new URL(request.url);
    const search = searchParams.get("search")?.trim();
    const status = searchParams.get("status");

    const where: Prisma.MemberWhereInput = {};
    if (search) {
      where.memberName = { contains: search, mode: "insensitive" };
    }
    if (status === "ACTIVE" || status === "INACTIVE") {
      where.status = status;
    }

    const members = await prisma.member.findMany({
      where,
      orderBy: { memberName: "asc" },
      include: { _count: { select: { transactions: true } } },
    });

    return NextResponse.json({ members });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(request: NextRequest) {
  try {
    const session = await requireAdminSession();
    const formData = await request.formData();
    const data = createMemberSchema.parse({
      memberName: formString(formData.get("memberName")) ?? "",
      phoneNumber: formString(formData.get("phoneNumber")),
      description: formString(formData.get("description")),
    });

    let profileImage: string | null = null;
    const file = formData.get("file");
    if (file instanceof File && file.size > 0) {
      if (file.size > MAX_SIZE) {
        throw new KnownApiError(`Image exceeds the maximum allowed size of ${Math.round(MAX_SIZE / 1024 / 1024)}MB`, 400);
      }
      const ext = ALLOWED_IMAGE_MIME_TO_EXT[file.type];
      if (!ext) {
        throw new KnownApiError("Unsupported image type. Use JPEG, PNG or WebP.", 400);
      }
      const buffer = Buffer.from(await file.arrayBuffer());
      if (!matchesImageSignature(buffer, file.type)) {
        throw new KnownApiError("The file content does not match a valid image of the declared type.", 400);
      }
      const filename = `${crypto.randomUUID()}.${ext}`;
      profileImage = await uploadImage("members", filename, buffer, file.type);
    }

    const member = await prisma.member.create({
      data: {
        memberName: data.memberName,
        phoneNumber: data.phoneNumber || null,
        description: data.description || null,
        profileImage,
      },
    });

    await recordAuditLog({
      adminId: session.adminId!,
      action: "CREATE",
      entityType: "Member",
      entityId: member.id,
      details: `Created member "${member.memberName}"`,
    });

    return NextResponse.json({ member }, { status: 201 });
  } catch (error) {
    return handleApiError(error);
  }
}
