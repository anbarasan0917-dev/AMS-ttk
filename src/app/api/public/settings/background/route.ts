import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { handleApiError } from "@/lib/apiHelpers";

const KEYS = {
  imagePath: "background_image_path",
  position: "background_position",
  size: "background_size",
  overlayOpacity: "background_overlay_opacity",
};

export async function GET() {
  try {
    const rows = await prisma.websiteSetting.findMany({
      where: { settingKey: { in: Object.values(KEYS) } },
    });
    const map: Record<string, string | null> = {};
    for (const row of rows) map[row.settingKey] = row.settingValue;

    return NextResponse.json({
      imagePath: map[KEYS.imagePath] ?? null,
      position: map[KEYS.position] ?? "center",
      size: map[KEYS.size] ?? "cover",
      overlayOpacity: map[KEYS.overlayOpacity] ?? "0.5",
    });
  } catch (error) {
    return handleApiError(error);
  }
}
