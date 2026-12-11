"use client";

import { useRef, useState } from "react";
import useSWR from "swr";
import { toast } from "sonner";
import { KeyRound, UserCircle, Camera, Trash2, ShieldCheck } from "lucide-react";
import { useRouter } from "next/navigation";
import { fetcher, postJson, ApiError } from "@/lib/fetcher";
import { inputClass, labelClass, primaryButtonClass } from "@/components/ui/formStyles";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";

const ACCEPTED_TYPES = ["image/jpeg", "image/png", "image/webp"];
const MAX_SIZE_BYTES = 5 * 1024 * 1024;

interface ProfileResponse {
  id: string;
  username: string;
  role: "SUPER_ADMIN" | "ADMIN";
  profileImage: string | null;
}

function ProfileSection() {
  const router = useRouter();
  const { data, mutate } = useSWR<ProfileResponse>("/api/admin/settings/profile", fetcher);
  const [username, setUsername] = useState("");
  const [loadedFrom, setLoadedFrom] = useState<ProfileResponse | null>(null);
  const [file, setFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  if (data && data !== loadedFrom) {
    setLoadedFrom(data);
    setUsername(data.username);
  }

  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const selected = e.target.files?.[0] ?? null;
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

  async function handleSave() {
    setSaving(true);
    try {
      const formData = new FormData();
      if (file) formData.append("file", file);
      if (data && username.trim() && username.trim() !== data.username) {
        formData.append("username", username.trim());
      }
      const res = await fetch("/api/admin/settings/profile", { method: "POST", body: formData });
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error(body.error ?? "Failed to save");
      }
      toast.success("Profile updated");
      setFile(null);
      setPreviewUrl(null);
      if (fileInputRef.current) fileInputRef.current.value = "";
      await mutate();
      router.refresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to save");
    } finally {
      setSaving(false);
    }
  }

  async function handleRemovePhoto() {
    const res = await fetch("/api/admin/settings/profile", { method: "DELETE" });
    if (!res.ok) {
      toast.error("Failed to remove profile photo");
      return;
    }
    toast.success("Profile photo removed");
    await mutate();
    router.refresh();
  }

  const displayImage = previewUrl ?? data?.profileImage ?? null;
  const dirty = Boolean(file) || (data ? username.trim() !== data.username && username.trim().length > 0 : false);

  return (
    <div className="overflow-hidden rounded-xl border border-border bg-surface">
      <div className="h-20 bg-gradient-to-r from-brand/25 via-brand/10 to-transparent" />
      <div className="flex flex-col items-center gap-3 px-5 pb-5 pt-0">
        <div className="relative -mt-12">
          <span className="flex h-24 w-24 flex-shrink-0 items-center justify-center overflow-hidden rounded-full border-4 border-surface bg-surface-alt text-muted shadow-sm">
            {displayImage ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={displayImage} alt="Profile" className="h-full w-full object-cover" />
            ) : (
              <UserCircle size={52} />
            )}
          </span>
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            aria-label="Change profile photo"
            className="absolute bottom-0 right-0 flex h-8 w-8 items-center justify-center rounded-full border-2 border-surface bg-brand text-brand-foreground shadow-sm transition hover:opacity-90"
          >
            <Camera size={14} />
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            onChange={handleFileChange}
            className="hidden"
          />
        </div>

        <div className="flex flex-col items-center gap-1 text-center">
          <p className="text-lg font-semibold text-foreground">{data?.username ?? " "}</p>
          <span className="flex items-center gap-1 rounded-full bg-surface-alt px-2.5 py-0.5 text-xs font-medium text-muted">
            {data?.role === "SUPER_ADMIN" ? (
              <>
                <ShieldCheck size={12} className="text-brand" /> Super Admin
              </>
            ) : (
              "Admin"
            )}
          </span>
        </div>

        <div className="flex items-center gap-3 text-xs text-muted">
          <span>JPEG, PNG or WebP · up to 5MB</span>
          {data?.profileImage && (
            <ConfirmDialog
              title="Remove profile photo?"
              description="Your avatar will go back to the default icon."
              confirmLabel="Remove"
              onConfirm={handleRemovePhoto}
              trigger={
                <button type="button" className="flex items-center gap-1 font-medium text-expense hover:underline">
                  <Trash2 size={12} /> Remove photo
                </button>
              }
            />
          )}
        </div>

        <div className="mt-2 flex w-full flex-col gap-1.5 text-left">
          <label className={labelClass}>Username</label>
          <input value={username} onChange={(e) => setUsername(e.target.value)} className={inputClass} />
        </div>

        <button onClick={handleSave} disabled={saving || !dirty} className={`${primaryButtonClass} mt-1 w-full justify-center`}>
          {saving ? "Saving..." : "Save Profile"}
        </button>
      </div>
    </div>
  );
}

export default function AdminSettingsPage() {
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [saving, setSaving] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (newPassword !== confirmPassword) {
      toast.error("New password and confirmation do not match");
      return;
    }
    setSaving(true);
    try {
      await postJson("/api/admin/settings/password", { currentPassword, newPassword });
      toast.success("Password changed successfully");
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "Failed to change password");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-2xl font-semibold text-foreground">Settings</h1>
        <p className="text-sm text-muted">Manage your profile, photo and password.</p>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <ProfileSection />

        <div className="h-fit rounded-xl border border-border bg-surface p-5">
          <h2 className="mb-4 flex items-center gap-2 text-base font-semibold text-foreground">
            <KeyRound size={18} /> Change Password
          </h2>
          <form onSubmit={handleSubmit} className="flex flex-col gap-4">
            <div className="flex flex-col gap-1">
              <label className={labelClass}>Current Password</label>
              <input
                required
                type="password"
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                className={inputClass}
              />
            </div>
            <div className="flex flex-col gap-1">
              <label className={labelClass}>New Password</label>
              <input
                required
                type="password"
                minLength={8}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                className={inputClass}
              />
            </div>
            <div className="flex flex-col gap-1">
              <label className={labelClass}>Confirm New Password</label>
              <input
                required
                type="password"
                minLength={8}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                className={inputClass}
              />
            </div>
            <button type="submit" disabled={saving} className={`${primaryButtonClass} mt-2`}>
              {saving ? "Updating..." : "Update Password"}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
