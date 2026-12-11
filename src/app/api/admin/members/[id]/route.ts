import { NextRequest, NextResponse } from "next/server";
import crypto from "crypto";
import { prisma } from "@/lib/prisma";
import { requireAdminSession } from "@/lib/session";
import { updateMemberSchema } from "@/lib/validation";
import { handleApiError, KnownApiError } from "@/lib/apiHelpers";
import { recordAuditLog } from "@/lib/audit";
import { toNumber } from "@/lib/money";
import { TransactionType } from "@prisma/client";
import { ALLOWED_IMAGE_MIME_TO_EXT, matchesImageSignature } from "@/lib/imageUpload";
import { uploadImage, deleteImage } from "@/lib/blobStorage";

const MAX_SIZE = Number(process.env.MAX_UPLOAD_SIZE_BYTES ?? 5 * 1024 * 1024);

function formString(value: FormDataEntryValue | null): string | undefined {
  return typeof value === "string" ? value : undefined;
}

export async function GET(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    await requireAdminSession();
    const { id } = await params;

    const member = await prisma.member.findUnique({
      where: { id },
      include: {
        transactions: {
          orderBy: { transactionDate: "desc" },
          include: { category: true },
        },
      },
    });

    if (!member) {
      return NextResponse.json({ error: "Member not found" }, { status: 404 });
    }

    let totalIncome = 0;
    let totalExpense = 0;
    for (const t of member.transactions) {
      const amount = toNumber(t.amount);
      if (t.transactionType === TransactionType.INCOME) totalIncome += amount;
      else totalExpense += amount;
    }

    return NextResponse.json({
      member,
      summary: { totalIncome, totalExpense, balance: totalIncome - totalExpense },
    });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function PATCH(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const session = await requireAdminSession();
    const { id } = await params;
    const formData = await request.formData();
    const data = updateMemberSchema.parse({
      memberName: formString(formData.get("memberName")),
      phoneNumber: formString(formData.get("phoneNumber")),
      description: formString(formData.get("description")),
      status: formString(formData.get("status")) || undefined,
    });

    const existing = await prisma.member.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json({ error: "Member not found" }, { status: 404 });
    }

    let oldImageToDelete: string | null = null;
    let profileImageUpdate: { profileImage?: string | null } = {};
    const file = formData.get("file");
    const removePhoto = formString(formData.get("removePhoto")) === "true";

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
      oldImageToDelete = existing.profileImage;
      profileImageUpdate = { profileImage: await uploadImage("members", filename, buffer, file.type) };
    } else if (removePhoto && existing.profileImage) {
      oldImageToDelete = existing.profileImage;
      profileImageUpdate = { profileImage: null };
    }

    const member = await prisma.member.update({
      where: { id },
      data: {
        ...(data.memberName !== undefined && { memberName: data.memberName }),
        ...(data.phoneNumber !== undefined && { phoneNumber: data.phoneNumber || null }),
        ...(data.description !== undefined && { description: data.description || null }),
        ...(data.status !== undefined && { status: data.status }),
        ...profileImageUpdate,
      },
    });

    if (oldImageToDelete) {
      await deleteImage(oldImageToDelete);
    }

    await recordAuditLog({
      adminId: session.adminId!,
      action: "UPDATE",
      entityType: "Member",
      entityId: member.id,
      details: `Updated member "${member.memberName}"`,
    });

    return NextResponse.json({ member });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function DELETE(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const session = await requireAdminSession();
    const { id } = await params;

    const existing = await prisma.member.findUnique({
      where: { id },
      include: { _count: { select: { transactions: true } } },
    });
    if (!existing) {
      return NextResponse.json({ error: "Member not found" }, { status: 404 });
    }

    if (existing._count.transactions > 0) {
      throw new KnownApiError(
        "This member has existing transactions and cannot be deleted. Deactivate the member instead.",
        409
      );
    }

    await prisma.member.delete({ where: { id } });
    if (existing.profileImage) await deleteImage(existing.profileImage);

    await recordAuditLog({
      adminId: session.adminId!,
      action: "DELETE",
      entityType: "Member",
      entityId: id,
      details: `Deleted member "${existing.memberName}"`,
    });

    return NextResponse.json({ ok: true });
  } catch (error) {
    return handleApiError(error);
  }
}
