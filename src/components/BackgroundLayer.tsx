import type { BackgroundSettings } from "@/lib/websiteSettings";

export function BackgroundLayer({ settings }: { settings: BackgroundSettings }) {
  if (!settings.imagePath) return null;

  return (
    <div className="fixed inset-0 -z-10 pointer-events-none" aria-hidden>
      <div
        className="absolute inset-0"
        style={{
          backgroundImage: `url(${settings.imagePath})`,
          backgroundPosition: settings.position,
          backgroundSize: settings.size,
          backgroundRepeat: "no-repeat",
        }}
      />
      <div
        className="absolute inset-0 bg-background"
        style={{ opacity: settings.overlayOpacity }}
      />
    </div>
  );
}
