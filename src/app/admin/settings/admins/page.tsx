"use client";

import { useState } from "react";
import useSWR from "swr";
import { toast } from "sonner";
import { Plus, Pencil, Trash2, ShieldCheck, Lock } from "lucide-react";
import { fetcher, postJson, deleteRequest, ApiError } from "@/lib/fetcher";
import { Badge } from "@/components/ui/Badge";
import { Modal } from "@/components/ui/Modal";
import { LoadingState, ErrorState, EmptyState } from "@/components/ui/States";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { inputClass, labelClass, primaryButtonClass, secondaryButtonClass } from "@/components/ui/formStyles";

type AdminRole = "SUPER_ADMIN" | "ADMIN";

interface AdminAccount {
  id: string;
  username: string;
  role: AdminRole;
  createdAt: string;
}

interface AdminsResponse {
  admins: AdminAccount[];
}

interface MeResponse {
  authenticated: boolean;
  adminId?: string;
  username?: string;
  role?: AdminRole;
}

export default function ManageAdminsPage() {
  const { data: me } = useSWR<MeResponse>("/api/auth/me", fetcher);
  const { data, error, isLoading, mutate } = useSWR<AdminsResponse>("/api/admin/admins", fetcher);
  const [formOpen, setFormOpen] = useState(false);
  const [editingAdmin, setEditingAdmin] = useState<AdminAccount | null>(null);

  const isSuperAdmin = me?.role === "SUPER_ADMIN";

  async function handleDelete(admin: AdminAccount) {
    try {
      await deleteRequest(`/api/admin/admins/${admin.id}`);
      toast.success(`Admin "${admin.username}" deleted`);
      mutate();
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "Failed to delete admin");
    }
  }

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold text-foreground">Manage Admins</h1>
          <p className="text-sm text-muted">
            Create and manage admin accounts. Super admin accounts can only be edited or removed by another super
            admin.
          </p>
        </div>
        <button
          onClick={() => {
            setEditingAdmin(null);
            setFormOpen(true);
          }}
          className={primaryButtonClass}
        >
          <Plus size={16} /> Add Admin
        </button>
      </div>

      {isLoading && <LoadingState />}
      {error && <ErrorState description="Could not load admin accounts." />}
      {data && data.admins.length === 0 && (
        <EmptyState title="No admin accounts found" description="Add an admin to get started." />
      )}

      {data && data.admins.length > 0 && (
        <div className="max-h-[60vh] overflow-auto rounded-xl border border-border bg-surface">
          <table className="w-full text-left text-sm">
            <thead className="sticky top-0 z-10 border-b border-border bg-surface-alt text-xs uppercase tracking-wide text-muted">
              <tr>
                <th className="px-4 py-3">Username</th>
                <th className="px-4 py-3">Role</th>
                <th className="px-4 py-3">Created</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {data.admins.map((admin) => {
                const isSelf = admin.id === me?.adminId;
                const isProtected = admin.role === "SUPER_ADMIN" && !isSuperAdmin;
                const canDelete = !isSelf && !isProtected && data.admins.length > 1;

                return (
                  <tr key={admin.id} className="hover:bg-surface-alt/60">
                    <td className="px-4 py-3 font-medium text-foreground">
                      {admin.username}
                      {isSelf && <span className="ml-2 text-xs text-muted">(you)</span>}
                    </td>
                    <td className="px-4 py-3">
                      {admin.role === "SUPER_ADMIN" ? (
                        <Badge tone="brand">
                          <ShieldCheck size={12} /> Super Admin
                        </Badge>
                      ) : (
                        <Badge tone="default">Admin</Badge>
                      )}
                    </td>
                    <td className="px-4 py-3 text-muted">
                      {new Date(admin.createdAt).toLocaleDateString("en-IN")}
                    </td>
                    <td className="px-4 py-3 text-right">
                      {isProtected ? (
                        <span
                          className="inline-flex items-center gap-1.5 text-xs text-muted"
                          title="Only a super admin can modify this account"
                        >
                          <Lock size={13} /> Protected
                        </span>
                      ) : (
                        <div className="flex justify-end gap-1">
                          <button
                            onClick={() => {
                              setEditingAdmin(admin);
                              setFormOpen(true);
                            }}
                            className="rounded-md p-1.5 text-muted hover:bg-surface-alt hover:text-brand"
                            aria-label="Edit admin"
                          >
                            <Pencil size={15} />
                          </button>
                          {canDelete && (
                            <ConfirmDialog
                              title="Delete admin account?"
                              description={`This will permanently remove "${admin.username}"'s access.`}
                              confirmLabel="Delete"
                              onConfirm={() => handleDelete(admin)}
                              trigger={
                                <button
                                  className="rounded-md p-1.5 text-muted hover:bg-surface-alt hover:text-expense"
                                  aria-label="Delete admin"
                                >
                                  <Trash2 size={15} />
                                </button>
                              }
                            />
                          )}
                        </div>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      <AdminFormModal
        open={formOpen}
        admin={editingAdmin}
        isSelf={editingAdmin?.id === me?.adminId}
        canAssignRole={isSuperAdmin}
        onClose={() => setFormOpen(false)}
        onSaved={() => {
          setFormOpen(false);
          mutate();
        }}
      />
    </div>
  );
}

function AdminFormModal({
  open,
  admin,
  isSelf,
  canAssignRole,
  onClose,
  onSaved,
}: {
  open: boolean;
  admin: AdminAccount | null;
  isSelf: boolean;
  canAssignRole: boolean;
  onClose: () => void;
  onSaved: () => void;
}) {
  const [username, setUsername] = useState(admin?.username ?? "");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState<AdminRole>(admin?.role ?? "ADMIN");
  const [saving, setSaving] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      if (admin) {
        const payload: Record<string, string> = { username };
        if (password) payload.password = password;
        if (canAssignRole && !isSelf) payload.role = role;
        await postJson(`/api/admin/admins/${admin.id}`, payload, "PATCH");
        toast.success("Admin updated");
      } else {
        const payload: Record<string, string> = { username, password };
        if (canAssignRole) payload.role = role;
        await postJson("/api/admin/admins", payload);
        toast.success("Admin created");
      }
      onSaved();
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "Failed to save admin");
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal open={open} onClose={onClose} title={admin ? "Edit Admin" : "Add Admin"} key={admin?.id ?? "new"}>
      <form onSubmit={handleSubmit} className="flex flex-col gap-4">
        <div className="flex flex-col gap-1">
          <label className={labelClass}>Username *</label>
          <input
            required
            minLength={3}
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            className={inputClass}
          />
        </div>
        <div className="flex flex-col gap-1">
          <label className={labelClass}>{admin ? "New Password" : "Password *"}</label>
          <input
            required={!admin}
            type="password"
            minLength={8}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder={admin ? "Leave blank to keep current password" : undefined}
            className={inputClass}
          />
        </div>
        {canAssignRole && !isSelf && (
          <div className="flex flex-col gap-1">
            <label className={labelClass}>Role</label>
            <select value={role} onChange={(e) => setRole(e.target.value as AdminRole)} className={inputClass}>
              <option value="ADMIN">Admin</option>
              <option value="SUPER_ADMIN">Super Admin</option>
            </select>
          </div>
        )}
        <div className="mt-2 flex justify-end gap-2">
          <button type="button" onClick={onClose} className={secondaryButtonClass}>
            Cancel
          </button>
          <button type="submit" disabled={saving} className={primaryButtonClass}>
            {saving ? "Saving..." : "Save"}
          </button>
        </div>
      </form>
    </Modal>
  );
}
