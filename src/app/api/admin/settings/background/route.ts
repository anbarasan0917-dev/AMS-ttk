import { NextRequest, NextResponse } from "next/server";
import { writeFile, unlink, mkdir } from "fs/promises";
import path from "path";
import crypto from "crypto";
import { prisma } from "@/lib/prisma";
import { requireAdminSession } from "@/lib/session";
import { handleApiError, KnownApiError } from "@/lib/apiHelpers";
import { recordAuditLog } from "@/lib/audit";
import { ALLOWED_IMAGE_MIME_TO_EXT, matchesImageSignature } from "@/lib/imageUpload";

const UPLOAD_DIR = path.join(process.cwd(), "public", "uploads", "backgrounds");
const MAX_SIZE = Number(process.env.MAX_UPLOAD_SIZE_BYTES ?? 5 * 1024 * 1024);

const SETTING_KEYS = {
  imagePath: "background_image_path",
  position: "background_position",
  size: "background_size",
  overlayOpacity: "background_overlay_opacity",
  contentOpacity: "background_content_opacity",
} as const;

async function getSettingsMap(): Promise<Record<string, string | null>> {
  const rows = await prisma.websiteSetting.findMany({
    where: { settingKey: { in: Object.values(SETTING_KEYS) } },
  });
  const map: Record<string, string | null> = {};
  for (const row of rows) map[row.settingKey] = row.settingValue;
  return map;
}

export async function GET() {
  try {
    await requireAdminSession();
    const settings = await getSettingsMap();
    return NextResponse.json({
      imagePath: settings[SETTING_KEYS.imagePath] ?? null,
      position: settings[SETTING_KEYS.position] ?? "center",
      size: settings[SETTING_KEYS.size] ?? "cover",
      overlayOpacity: settings[SETTING_KEYS.overlayOpacity] ?? "0.5",
      contentOpacity: settings[SETTING_KEYS.contentOpacity] ?? "1",
    });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(request: NextRequest) {
  try {
    const session = await requireAdminSession();
    const formData = await request.formData();
    const file = formData.get("file");
    const position = formData.get("position");
    const size = formData.get("size");
    const overlayOpacity = formData.get("overlayOpacity");
    const contentOpacity = formData.get("contentOpacity");

    const updates: { key: string; value: string }[] = [];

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

      const existing = await prisma.websiteSetting.findUnique({
        where: { settingKey: SETTING_KEYS.imagePath },
      });
      if (existing?.settingValue) {
        const oldPath = path.join(process.cwd(), "public", existing.settingValue.replace(/^\//, ""));
        await unlink(oldPath).catch(() => undefined);
      }

      updates.push({ key: SETTING_KEYS.imagePath, value: `/uploads/backgrounds/${filename}` });
    }

    if (typeof position === "string" && position) {
      updates.push({ key: SETTING_KEYS.position, value: position });
    }
    if (typeof size === "string" && size) {
      updates.push({ key: SETTING_KEYS.size, value: size });
    }
    if (typeof overlayOpacity === "string" && overlayOpacity) {
      const value = Math.min(1, Math.max(0, Number(overlayOpacity)));
      updates.push({ key: SETTING_KEYS.overlayOpacity, value: String(value) });
    }
    if (typeof contentOpacity === "string" && contentOpacity) {
      const value = Math.min(1, Math.max(0, Number(contentOpacity)));
      updates.push({ key: SETTING_KEYS.contentOpacity, value: String(value) });
    }

    for (const update of updates) {
      await prisma.websiteSetting.upsert({
        where: { settingKey: update.key },
        update: { settingValue: update.value },
        create: { settingKey: update.key, settingValue: update.value },
      });
    }

    await recordAuditLog({
      adminId: session.adminId!,
      action: "UPDATE",
      entityType: "WebsiteSetting",
      details: "Updated website background customization",
    });

    const settings = await getSettingsMap();
    return NextResponse.json({
      imagePath: settings[SETTING_KEYS.imagePath] ?? null,
      position: settings[SETTING_KEYS.position] ?? "center",
      size: settings[SETTING_KEYS.size] ?? "cover",
      overlayOpacity: settings[SETTING_KEYS.overlayOpacity] ?? "0.5",
      contentOpacity: settings[SETTING_KEYS.contentOpacity] ?? "1",
    });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function DELETE() {
  try {
    const session = await requireAdminSession();
    const existing = await prisma.websiteSetting.findUnique({
      where: { settingKey: SETTING_KEYS.imagePath },
    });
    if (existing?.settingValue) {
      const oldPath = path.join(process.cwd(), "public", existing.settingValue.replace(/^\//, ""));
      await unlink(oldPath).catch(() => undefined);
      await prisma.websiteSetting.delete({ where: { settingKey: SETTING_KEYS.imagePath } });
    }

    await recordAuditLog({
      adminId: session.adminId!,
      action: "DELETE",
      entityType: "WebsiteSetting",
      details: "Removed website background image",
    });

    return NextResponse.json({ ok: true });
  } catch (error) {
    return handleApiError(error);
  }
}
