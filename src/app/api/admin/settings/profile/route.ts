import { NextRequest, NextResponse } from "next/server";
import { writeFile, unlink, mkdir } from "fs/promises";
import path from "path";
import crypto from "crypto";
import { prisma } from "@/lib/prisma";
import { getSession, requireAdminSession } from "@/lib/session";
import { updateProfileSchema } from "@/lib/validation";
import { handleApiError, KnownApiError } from "@/lib/apiHelpers";
import { recordAuditLog } from "@/lib/audit";
import { ALLOWED_IMAGE_MIME_TO_EXT, matchesImageSignature } from "@/lib/imageUpload";

const UPLOAD_DIR = path.join(process.cwd(), "public", "uploads", "avatars");
const MAX_SIZE = Number(process.env.MAX_UPLOAD_SIZE_BYTES ?? 5 * 1024 * 1024);

function serialize(admin: { id: string; username: string; role: string; profileImage: string | null }) {
  return {
    id: admin.id,
    username: admin.username,
    role: admin.role,
    profileImage: admin.profileImage,
  };
}

async function deleteAvatarFile(relativePath: string | null) {
  if (!relativePath) return;
  const oldPath = path.join(process.cwd(), "public", relativePath.replace(/^\//, ""));
  await unlink(oldPath).catch(() => undefined);
}

export async function GET() {
  try {
    const session = await requireAdminSession();
    const admin = await prisma.admin.findUnique({ where: { id: session.adminId! } });
    if (!admin) {
      throw new KnownApiError("Admin not found", 404);
    }
    return NextResponse.json(serialize(admin));
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(request: NextRequest) {
  try {
    const session = await requireAdminSession();
    const admin = await prisma.admin.findUnique({ where: { id: session.adminId! } });
    if (!admin) {
      throw new KnownApiError("Admin not found", 404);
    }

    const formData = await request.formData();
    const file = formData.get("file");
    const usernameRaw = formData.get("username");

    const { username } = updateProfileSchema.parse({
      username: typeof usernameRaw === "string" && usernameRaw ? usernameRaw : undefined,
    });

    const data: { username?: string; profileImage?: string } = {};

    if (username && username !== admin.username) {
      const existing = await prisma.admin.findUnique({ where: { username } });
      if (existing) {
        throw new KnownApiError("Username is already taken", 409);
      }
      data.username = username;
    }

    let oldAvatarToDelete: string | null = null;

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
      await mkdir(UPLOAD_DIR, { recursive: true });
      await writeFile(path.join(UPLOAD_DIR, filename), buffer);

      oldAvatarToDelete = admin.profileImage;
      data.profileImage = `/uploads/avatars/${filename}`;
    }

    const updated = Object.keys(data).length > 0
      ? await prisma.admin.update({ where: { id: admin.id }, data })
      : admin;

    if (oldAvatarToDelete) {
      await deleteAvatarFile(oldAvatarToDelete);
    }

    if (data.username) {
      const liveSession = await getSession();
      liveSession.username = data.username;
      await liveSession.save();
    }

    await recordAuditLog({
      adminId: admin.id,
      action: "UPDATE",
      entityType: "Admin",
      entityId: admin.id,
      details: "Updated own profile",
    });

    return NextResponse.json(serialize(updated));
  } catch (error) {
    return handleApiError(error);
  }
}

export async function DELETE() {
  try {
    const session = await requireAdminSession();
    const admin = await prisma.admin.findUnique({ where: { id: session.adminId! } });
    if (!admin) {
      throw new KnownApiError("Admin not found", 404);
    }
    if (admin.profileImage) {
      await deleteAvatarFile(admin.profileImage);
      await prisma.admin.update({ where: { id: admin.id }, data: { profileImage: null } });
    }

    await recordAuditLog({
      adminId: admin.id,
      action: "UPDATE",
      entityType: "Admin",
      entityId: admin.id,
      details: "Removed own profile photo",
    });

    return NextResponse.json({ ok: true });
  } catch (error) {
    return handleApiError(error);
  }
}
