import { prisma } from "@/lib/prisma";

export interface BackgroundSettings {
  imagePath: string | null;
  position: string;
  size: string;
  overlayOpacity: number;
  /** Opacity of card/panel backgrounds (bg-surface, bg-surface-alt), so the background image can show through content areas too. */
  contentOpacity: number;
}

const KEYS = {
  imagePath: "background_image_path",
  position: "background_position",
  size: "background_size",
  overlayOpacity: "background_overlay_opacity",
  contentOpacity: "background_content_opacity",
};

export async function getBackgroundSettings(): Promise<BackgroundSettings> {
  const rows = await prisma.websiteSetting.findMany({
    where: { settingKey: { in: Object.values(KEYS) } },
  });
  const map: Record<string, string | null> = {};
  for (const row of rows) map[row.settingKey] = row.settingValue;

  return {
    imagePath: map[KEYS.imagePath] ?? null,
    position: map[KEYS.position] ?? "center",
    size: map[KEYS.size] ?? "cover",
    overlayOpacity: Number(map[KEYS.overlayOpacity] ?? "0.5"),
    contentOpacity: Number(map[KEYS.contentOpacity] ?? "1"),
  };
}
