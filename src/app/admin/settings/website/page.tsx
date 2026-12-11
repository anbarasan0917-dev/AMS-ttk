"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import useSWR from "swr";
import { toast } from "sonner";
import { UploadCloud, Trash2, X, FileImage, AlignCenter, AlignStartVertical, AlignEndVertical, AlignStartHorizontal, AlignEndHorizontal, Maximize, Minimize, Scan } from "lucide-react";
import { fetcher } from "@/lib/fetcher";
import { LoadingState } from "@/components/ui/States";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { primaryButtonClass, secondaryButtonClass } from "@/components/ui/formStyles";

interface BackgroundSettings {
  imagePath: string | null;
  position: string;
  size: string;
  overlayOpacity: string;
  contentOpacity: string;
}

const ACCEPTED_TYPES = ["image/jpeg", "image/png", "image/webp"];
const MAX_SIZE_BYTES = 5 * 1024 * 1024;

function formatBytes(bytes: number) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

const POSITION_OPTIONS = [
  { value: "top", label: "Top", icon: AlignStartHorizontal },
  { value: "left", label: "Left", icon: AlignStartVertical },
  { value: "center", label: "Center", icon: AlignCenter },
  { value: "right", label: "Right", icon: AlignEndVertical },
  { value: "bottom", label: "Bottom", icon: AlignEndHorizontal },
];

const SIZE_OPTIONS = [
  { value: "cover", label: "Cover", icon: Maximize },
  { value: "contain", label: "Contain", icon: Scan },
  { value: "auto", label: "Auto", icon: Minimize },
];

export default function WebsiteCustomizationPage() {
  const router = useRouter();
  const { data, isLoading, mutate } = useSWR<BackgroundSettings>("/api/admin/settings/background", fetcher);
  const [file, setFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [position, setPosition] = useState("center");
  const [size, setSize] = useState("cover");
  const [overlayOpacity, setOverlayOpacity] = useState("0.5");
  const [contentOpacity, setContentOpacity] = useState("1");
  const [saving, setSaving] = useState(false);
  const [dragActive, setDragActive] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [loadedFrom, setLoadedFrom] = useState<BackgroundSettings | null>(null);

  if (data && data !== loadedFrom) {
    setLoadedFrom(data);
    setPosition(data.position);
    setSize(data.size);
    setOverlayOpacity(data.overlayOpacity);
    setContentOpacity(data.contentOpacity);
  }

  function applyFile(selected: File | null) {
    if (selected) {
      if (!ACCEPTED_TYPES.includes(selected.type)) {
        toast.error("Only JPEG, PNG or WebP images are allowed");
        return;
      }
      if (selected.size > MAX_SIZE_BYTES) {
        toast.error("Image must be 5MB or smaller");
        return;
      }
    }
    setFile(selected);
    setPreviewUrl(selected ? URL.createObjectURL(selected) : null);
  }

  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    applyFile(e.target.files?.[0] ?? null);
  }

  function handleDrop(e: React.DragEvent<HTMLDivElement>) {
    e.preventDefault();
    setDragActive(false);
    applyFile(e.dataTransfer.files?.[0] ?? null);
  }

  function clearPendingFile() {
    setFile(null);
    setPreviewUrl(null);
    if (fileInputRef.current) fileInputRef.current.value = "";
  }

  async function handleSave() {
    setSaving(true);
    try {
      const formData = new FormData();
      if (file) formData.append("file", file);
      formData.append("position", position);
      formData.append("size", size);
      formData.append("overlayOpacity", overlayOpacity);
      formData.append("contentOpacity", contentOpacity);

      const res = await fetch("/api/admin/settings/background", { method: "POST", body: formData });
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error(body.error ?? "Failed to save");
      }
      toast.success("Website customization saved");
      setFile(null);
      setPreviewUrl(null);
      await mutate();
      router.refresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to save");
    } finally {
      setSaving(false);
    }
  }

  async function handleRemove() {
    const res = await fetch("/api/admin/settings/background", { method: "DELETE" });
    if (!res.ok) {
      toast.error("Failed to remove background image");
      return;
    }
    toast.success("Background image removed");
    await mutate();
    router.refresh();
  }

  const displayImage = previewUrl ?? data?.imagePath;

  if (isLoading) return <LoadingState />;

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-2xl font-semibold text-foreground">Website Customization</h1>
        <p className="text-sm text-muted">Set a background image for the public site and admin dashboard.</p>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="flex flex-col gap-5 rounded-xl border border-border bg-surface p-5">
          <div className="flex flex-col gap-2">
            <span className="text-sm font-medium text-foreground">Background Image</span>

            <input
              ref={fileInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={handleFileChange}
              className="hidden"
            />

            {file ? (
              <div className="flex items-center gap-3 rounded-xl border border-border bg-surface-alt p-3">
                <div className="flex h-12 w-12 flex-shrink-0 items-center justify-center overflow-hidden rounded-lg bg-surface">
                  {previewUrl && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={previewUrl} alt="Selected background preview" className="h-full w-full object-cover" />
                  )}
                </div>
                <div className="flex min-w-0 flex-1 flex-col">
                  <span className="truncate text-sm font-medium text-foreground">{file.name}</span>
                  <span className="text-xs text-muted">{formatBytes(file.size)} · ready to upload</span>
                </div>
                <button
                  type="button"
                  onClick={clearPendingFile}
                  aria-label="Remove selected file"
                  className="flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-lg text-muted transition hover:bg-surface hover:text-expense"
                >
                  <X size={16} />
                </button>
              </div>
            ) : (
              <div
                role="button"
                tabIndex={0}
                onClick={() => fileInputRef.current?.click()}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") fileInputRef.current?.click();
                }}
                onDragOver={(e) => {
                  e.preventDefault();
                  setDragActive(true);
                }}
                onDragLeave={() => setDragActive(false)}
                onDrop={handleDrop}
                className={`flex cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed p-8 text-center transition ${
                  dragActive
                    ? "border-brand bg-brand/5"
                    : "border-border bg-surface-alt hover:border-brand/60 hover:bg-brand/5"
                }`}
              >
                <span className="flex h-11 w-11 items-center justify-center rounded-full bg-surface text-brand">
                  <UploadCloud size={20} />
                </span>
                <p className="text-sm font-medium text-foreground">
                  <span className="text-brand">Click to upload</span> or drag and drop
                </p>
                <p className="text-xs text-muted">JPEG, PNG or WebP · up to 5MB</p>
              </div>
            )}

            {data?.imagePath && !file && (
              <div className="flex items-center gap-2 text-xs text-muted">
                <FileImage size={14} />
                A background image is currently active. Upload a new one to replace it.
              </div>
            )}
          </div>

          <div className="flex flex-col gap-2">
            <span className="text-sm font-medium text-foreground">Position</span>
            <div className="flex flex-wrap gap-2">
              {POSITION_OPTIONS.map((opt) => {
                const Icon = opt.icon;
                const active = position === opt.value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => setPosition(opt.value)}
                    className={`flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-sm font-medium transition ${
                      active
                        ? "border-brand bg-brand text-brand-foreground"
                        : "border-border bg-surface-alt text-muted hover:text-foreground"
                    }`}
                  >
                    <Icon size={15} />
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex flex-col gap-2">
            <span className="text-sm font-medium text-foreground">Size</span>
            <div className="flex gap-2">
              {SIZE_OPTIONS.map((opt) => {
                const Icon = opt.icon;
                const active = size === opt.value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => setSize(opt.value)}
                    className={`flex flex-1 items-center justify-center gap-1.5 rounded-lg border px-3 py-1.5 text-sm font-medium transition ${
                      active
                        ? "border-brand bg-brand text-brand-foreground"
                        : "border-border bg-surface-alt text-muted hover:text-foreground"
                    }`}
                  >
                    <Icon size={15} />
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex flex-col gap-2">
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium text-foreground">Overlay Opacity</span>
              <span className="rounded-md bg-surface-alt px-2 py-0.5 text-xs font-semibold text-foreground">
                {Math.round(Number(overlayOpacity) * 100)}%
              </span>
            </div>
            <input
              type="range"
              min="0"
              max="1"
              step="0.05"
              value={overlayOpacity}
              onChange={(e) => setOverlayOpacity(e.target.value)}
              className="h-2 w-full cursor-pointer appearance-none rounded-full bg-surface-alt accent-brand"
            />
            <p className="text-xs text-muted">Higher opacity improves text readability over busy images.</p>
          </div>

          <div className="flex flex-col gap-2">
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium text-foreground">Content Background Opacity</span>
              <span className="rounded-md bg-surface-alt px-2 py-0.5 text-xs font-semibold text-foreground">
                {Math.round(Number(contentOpacity) * 100)}%
              </span>
            </div>
            <input
              type="range"
              min="0"
              max="1"
              step="0.05"
              value={contentOpacity}
              onChange={(e) => setContentOpacity(e.target.value)}
              className="h-2 w-full cursor-pointer appearance-none rounded-full bg-surface-alt accent-brand"
            />
            <p className="text-xs text-muted">
              Lower this to let the background image show through card and panel backgrounds, not just the page margins.
            </p>
          </div>

          <div className="mt-1 flex gap-2 border-t border-border pt-4">
            <button onClick={handleSave} disabled={saving} className={primaryButtonClass}>
              <UploadCloud size={16} /> {saving ? "Saving..." : "Save Changes"}
            </button>
            {data?.imagePath && (
              <ConfirmDialog
                title="Remove background image?"
                description="The public site and admin dashboard will return to the default background."
                confirmLabel="Remove"
                onConfirm={handleRemove}
                trigger={
                  <button className={secondaryButtonClass}>
                    <Trash2 size={16} /> Remove
                  </button>
                }
              />
            )}
          </div>
        </div>

        <div className="flex flex-col gap-2">
          <span className="text-sm font-medium text-foreground">Live Preview</span>
          <div className="relative h-72 overflow-hidden rounded-xl border border-border bg-surface-alt shadow-sm lg:h-[26rem]">
            {displayImage ? (
              <>
                <div
                  className="absolute inset-0"
                  style={{
                    backgroundImage: `url(${displayImage})`,
                    backgroundPosition: position,
                    backgroundSize: size,
                    backgroundRepeat: "no-repeat",
                  }}
                />
                <div className="absolute inset-0 bg-background" style={{ opacity: Number(overlayOpacity) }} />
                <div className="absolute inset-0 flex items-center justify-center">
                  <span className="rounded-lg bg-surface/80 px-4 py-2 text-sm font-medium text-foreground shadow-sm">
                    Sample dashboard text
                  </span>
                </div>
              </>
            ) : (
              <div className="flex h-full flex-col items-center justify-center gap-2 text-sm text-muted">
                <FileImage size={28} className="opacity-50" />
                No background image set
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
