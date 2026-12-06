"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import PaginationControls from "@/components/pagination-controls";
import {
  AlertTriangle,
  CheckCircle2,
  ClipboardList,
  Filter,
  GraduationCap,
  KeyRound,
  Mail,
  Pencil,
  Plus,
  RefreshCw,
  RotateCcw,
  Search,
  ShieldCheck,
  Trash2,
  UserRound,
  Users,
  Wrench,
  X,
} from "lucide-react";

type UserRole = "ADMIN" | "MAHASISWA" | "DOSEN" | "TEKNISI";

type UserData = {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  createdAt: string;
  _count: {
    complaints: number;
    assignments: number;
    notifications: number;
  };
};

type Props = {
  initialUsers: UserData[];
  currentAdminId: string;
};

const roleOptions: {
  value: UserRole;
  label: string;
}[] = [
  { value: "ADMIN", label: "Admin" },
  { value: "MAHASISWA", label: "Mahasiswa" },
  { value: "DOSEN", label: "Dosen" },
  { value: "TEKNISI", label: "Teknisi" },
];

const emptyForm = {
  name: "",
  email: "",
  password: "",
  role: "MAHASISWA" as UserRole,
};

function roleLabel(role: string) {
  return roleOptions.find((item) => item.value === role)?.label ?? role;
}

function roleBadgeClass(role: string) {
  return `admin-badge admin-badge--${role.toLowerCase()}`;
}

function formatDate(value: string) {
  if (!value) return "-";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "-";

  return date.toLocaleString("id-ID", {
    day: "2-digit",
    month: "long",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function getTotalActivity(user: UserData) {
  return (
    (user._count?.complaints ?? 0) +
    (user._count?.assignments ?? 0) +
    (user._count?.notifications ?? 0)
  );
}

export default function UserManager({ initialUsers, currentAdminId }: Props) {
  const [users, setUsers] = useState<UserData[]>(initialUsers);
  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState("SEMUA");
  const [page, setPage] = useState(1);
  const pageSize = 15;

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<UserData | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<UserData | null>(null);

  const [form, setForm] = useState(emptyForm);
  const [loading, setLoading] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const formDialogRef = useRef<HTMLDialogElement>(null);
  const formCloseRef = useRef<HTMLButtonElement>(null);
  const deleteDialogRef = useRef<HTMLDialogElement>(null);
  const cancelDeleteRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const dialog = formDialogRef.current;
    if (!dialog) return;

    if (modalOpen && !dialog.open) {
      dialog.showModal();
      formCloseRef.current?.focus();
    } else if (!modalOpen && dialog.open) {
      dialog.close();
    }
  }, [modalOpen]);

  useEffect(() => {
    const dialog = deleteDialogRef.current;
    if (!dialog) return;

    if (deleteTarget && !dialog.open) {
      dialog.showModal();
      cancelDeleteRef.current?.focus();
    } else if (!deleteTarget && dialog.open) {
      dialog.close();
    }
  }, [deleteTarget]);

  const stats = useMemo(
    () => ({
      total: users.length,
      admin: users.filter((user) => user.role === "ADMIN").length,
      mahasiswa: users.filter((user) => user.role === "MAHASISWA").length,
      dosen: users.filter((user) => user.role === "DOSEN").length,
      teknisi: users.filter((user) => user.role === "TEKNISI").length,
    }),
    [users]
  );

  const roleStats = useMemo(
    () =>
      roleOptions.map((role) => ({
        ...role,
        total: users.filter((user) => user.role === role.value).length,
      })),
    [users]
  );

  const filteredUsers = useMemo(() => {
    const keyword = search.toLowerCase().trim();

    return users.filter((user) => {
      const matchSearch =
        user.name.toLowerCase().includes(keyword) ||
        user.email.toLowerCase().includes(keyword) ||
        user.id.toLowerCase().includes(keyword);

      const matchRole = roleFilter === "SEMUA" || user.role === roleFilter;

      return matchSearch && matchRole;
    });
  }, [users, search, roleFilter]);

  const totalPages = Math.max(1, Math.ceil(filteredUsers.length / pageSize));
  const currentPage = Math.min(page, totalPages);
  const paginatedUsers = useMemo(
    () =>
      filteredUsers.slice(
        (currentPage - 1) * pageSize,
        currentPage * pageSize
      ),
    [filteredUsers, currentPage, pageSize]
  );

  function openAdd() {
    setEditing(null);
    setForm({ ...emptyForm });
    setError("");
    setMessage("");
    setModalOpen(true);
  }

  function openEdit(user: UserData) {
    setEditing(user);

    setForm({
      name: user.name,
      email: user.email,
      password: "",
      role: user.role,
    });

    setError("");
    setMessage("");
    setModalOpen(true);
  }

  async function refreshUsers() {
    setRefreshing(true);
    setError("");

    try {
      const response = await fetch("/api/pengguna", {
        cache: "no-store",
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(
          result.message || "Gagal memperbarui data pengguna."
        );
      }

      setUsers(result.users ?? []);
      setMessage("Data pengguna berhasil diperbarui.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Terjadi kesalahan.");
    } finally {
      setRefreshing(false);
    }
  }

  async function saveUser(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();

    setLoading(true);
    setError("");
    setMessage("");

    try {
      const payload = {
        ...(editing ? { id: editing.id } : {}),
        name: form.name.trim(),
        email: form.email.trim().toLowerCase(),
        role: form.role,
        password: form.password,
      };

      const response = await fetch("/api/pengguna", {
        method: editing ? "PATCH" : "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(payload),
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(
          result.message || "Gagal menyimpan data pengguna."
        );
      }

      if (editing) {
        setUsers((current) =>
          current.map((user) =>
            user.id === editing.id ? result.user : user
          )
        );
      } else {
        setUsers((current) => [result.user, ...current]);
      }

      setModalOpen(false);
      setEditing(null);
      setForm({ ...emptyForm });
      setMessage(result.message || "Data pengguna berhasil disimpan.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Terjadi kesalahan.");
    } finally {
      setLoading(false);
    }
  }

  function requestDeleteUser(user: UserData) {
    if (user.id === currentAdminId) {
      setError("Anda tidak dapat menghapus akun sendiri.");
      return;
    }

    setError("");
    setMessage("");
    setDeleteTarget(user);
  }

  async function confirmDeleteUser() {
    const user = deleteTarget;
    if (!user || deleting) return;

    setDeleting(true);
    try {
      const response = await fetch("/api/pengguna", {
        method: "DELETE",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ id: user.id }),
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.message || "Gagal menghapus pengguna.");
      }

      setUsers((current) => current.filter((item) => item.id !== user.id));

      setMessage(result.message || "Pengguna berhasil dihapus.");
      setDeleteTarget(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Terjadi kesalahan.");
      setDeleteTarget(null);
    } finally {
      setDeleting(false);
    }
  }

  function resetFilters() {
    setSearch("");
    setRoleFilter("SEMUA");
    setPage(1);
  }

  const statItems = [
    {
      title: "Total pengguna",
      value: stats.total,
      icon: Users,
      iconClass: "admin-kpi-card__icon--blue",
    },
    {
      title: "Administrator",
      value: stats.admin,
      icon: ShieldCheck,
      iconClass: "admin-kpi-card__icon--maroon",
    },
    {
      title: "Mahasiswa",
      value: stats.mahasiswa,
      icon: GraduationCap,
      iconClass: "",
    },
    {
      title: "Dosen",
      value: stats.dosen,
      icon: UserRound,
      iconClass: "admin-kpi-card__icon--blue",
    },
    {
      title: "Teknisi",
      value: stats.teknisi,
      icon: Wrench,
      iconClass: "admin-kpi-card__icon--teal",
    },
  ];

  const hasActiveFilter = Boolean(search.trim()) || roleFilter !== "SEMUA";

  return (
    <>
      {message ? (
        <div
          className="admin-alert admin-alert--success"
          role="status"
          aria-live="polite"
        >
          <span className="inline-flex items-center gap-2">
            <CheckCircle2 size={16} aria-hidden="true" />
            <span>{message}</span>
          </span>
          <button
            type="button"
            className="admin-icon-btn"
            style={{ width: "28px", height: "28px" }}
            onClick={() => setMessage("")}
            aria-label="Tutup notifikasi"
          >
            <X size={14} aria-hidden="true" />
          </button>
        </div>
      ) : null}

      {error ? (
        <div className="admin-alert admin-alert--error" role="alert">
          <span className="inline-flex items-center gap-2">
            <AlertTriangle size={16} aria-hidden="true" />
            <span>{error}</span>
          </span>
          <button
            type="button"
            className="admin-icon-btn"
            style={{ width: "28px", height: "28px" }}
            onClick={() => setError("")}
            aria-label="Tutup pesan kesalahan"
          >
            <X size={14} aria-hidden="true" />
          </button>
        </div>
      ) : null}

      <section
        className="admin-kpi-grid admin-kpi-grid--5"
        aria-label="Statistik pengguna per role"
      >
        {statItems.map((item) => {
          const Icon = item.icon;
          return (
            <div className="admin-kpi-card" key={item.title}>
              <div className="admin-kpi-card__top">
                <span className="admin-kpi-card__label">{item.title}</span>
                <span
                  className={`admin-kpi-card__icon ${item.iconClass}`}
                  aria-hidden="true"
                >
                  <Icon size={16} />
                </span>
              </div>
              <p className="admin-kpi-card__value">{item.value}</p>
            </div>
          );
        })}
      </section>

      <section className="admin-panel">
        <div className="admin-panel__head">
          <div>
            <h2>Rekapitulasi Pengguna</h2>
            <p className="admin-panel__sub">
              Pilih peran untuk menyaring akun sesuai hak aksesnya.
            </p>
          </div>
        </div>

        <div className="admin-chip-grid">
          {roleStats.map((item) => (
            <button
              key={item.value}
              type="button"
              aria-pressed={roleFilter === item.value}
              onClick={() => {
                setRoleFilter(
                  roleFilter === item.value ? "SEMUA" : item.value
                );
                setPage(1);
              }}
              className="admin-chip-tile"
            >
              <span className="admin-chip-tile__label">{item.label}</span>
              <span className="admin-chip-tile__value">{item.total}</span>
              <span className="admin-table-sub">Akun terdaftar</span>
            </button>
          ))}
        </div>
      </section>

      <section className="admin-panel">
        <div className="admin-panel__head">
          <div>
            <h2>Daftar Pengguna</h2>
            <p className="admin-panel__sub">
              Kelola akun dan hak akses pengguna SIPERFA-PNL.
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={refreshUsers}
              disabled={refreshing}
              className="admin-btn admin-btn--secondary"
            >
              <RefreshCw
                size={15}
                className={refreshing ? "animate-spin" : ""}
                aria-hidden="true"
              />
              Perbarui
            </button>

            <button
              type="button"
              onClick={openAdd}
              className="admin-btn admin-btn--primary"
            >
              <Plus size={15} aria-hidden="true" />
              Tambah Pengguna
            </button>
          </div>
        </div>

        <div className="admin-toolbar">
          <div className="admin-search-box">
            <Search size={16} aria-hidden="true" />
            <label htmlFor="admin-user-search" className="admin-visually-hidden">
              Cari nama, email, atau ID pengguna
            </label>
            <input
              id="admin-user-search"
              type="search"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Cari nama, email, atau ID pengguna..."
              className="admin-input"
            />
          </div>

          <label
            htmlFor="admin-user-role-filter"
            className="admin-visually-hidden"
          >
            Filter pengguna berdasarkan peran
          </label>
          <select
            id="admin-user-role-filter"
            value={roleFilter}
            onChange={(e) => {
              setRoleFilter(e.target.value);
              setPage(1);
            }}
            className="admin-select admin-select--auto"
          >
            <option value="SEMUA">Semua Role</option>
            {roleOptions.map((item) => (
              <option key={item.value} value={item.value}>
                {item.label}
              </option>
            ))}
          </select>
        </div>

        <div className="admin-filter-bar">
          <div className="inline-flex items-center gap-2">
            <Filter size={13} aria-hidden="true" />
            <span>Filter role:</span>
            <strong style={{ color: "var(--admin-navy)" }}>
              {roleFilter === "SEMUA"
                ? "Semua Pengguna"
                : roleLabel(roleFilter)}
            </strong>
          </div>

          {hasActiveFilter ? (
            <button
              type="button"
              onClick={resetFilters}
              className="admin-text-link"
              style={{ border: 0, background: "transparent", cursor: "pointer" }}
            >
              <RotateCcw size={13} aria-hidden="true" />
              Reset Filter
            </button>
          ) : null}
        </div>

        <div
          className="admin-table-scroll"
          role="region"
          aria-label="Tabel daftar pengguna"
          tabIndex={0}
        >
          <table className="admin-data-table" style={{ minWidth: "920px" }}>
            <thead>
              <tr>
                <th scope="col">No.</th>
                <th scope="col">Nama Pengguna</th>
                <th scope="col">Email</th>
                <th scope="col">Role</th>
                <th scope="col">Aktivitas</th>
                <th scope="col">Terdaftar</th>
                <th scope="col">Status</th>
                <th scope="col">Aksi</th>
              </tr>
            </thead>

            <tbody>
              {paginatedUsers.map((user, index) => (
                <tr key={user.id}>
                  <td style={{ color: "var(--admin-muted)" }}>
                    {(currentPage - 1) * pageSize + index + 1}
                  </td>

                  <td>
                    <div className="admin-table-title">{user.name}</div>
                    <div className="admin-table-sub max-w-[180px] truncate">
                      ID: {user.id}
                    </div>
                  </td>

                  <td>
                    <span className="inline-flex items-center gap-1.5">
                      <Mail
                        size={13}
                        style={{ color: "var(--admin-muted)" }}
                        aria-hidden="true"
                      />
                      {user.email}
                    </span>
                  </td>

                  <td>
                    <span className={roleBadgeClass(user.role)}>
                      {roleLabel(user.role)}
                    </span>
                  </td>

                  <td>
                    <span className="inline-flex items-center gap-1.5 tabular-nums">
                      <ClipboardList
                        size={14}
                        style={{ color: "var(--admin-muted)" }}
                        aria-hidden="true"
                      />
                      {getTotalActivity(user)}
                    </span>
                  </td>

                  <td style={{ whiteSpace: "nowrap", fontSize: "12px", color: "var(--admin-muted)" }}>
                    {formatDate(user.createdAt)}
                  </td>

                  <td>
                    <span className="admin-badge admin-badge--selesai">
                      Aktif
                    </span>
                  </td>

                  <td>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => openEdit(user)}
                        aria-label={`Edit pengguna ${user.name}`}
                        className="admin-icon-btn"
                        title="Edit pengguna"
                      >
                        <Pencil size={15} aria-hidden="true" />
                      </button>

                      <button
                        type="button"
                        onClick={() => requestDeleteUser(user)}
                        disabled={user.id === currentAdminId}
                        aria-label={
                          user.id === currentAdminId
                            ? `Tidak dapat menghapus akun sendiri: ${user.name}`
                            : `Hapus pengguna ${user.name}`
                        }
                        className="admin-icon-btn admin-icon-btn--danger"
                        title={
                          user.id === currentAdminId
                            ? "Akun aktif tidak dapat dihapus"
                            : "Hapus pengguna"
                        }
                      >
                        <Trash2 size={15} aria-hidden="true" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}

              {filteredUsers.length === 0 ? (
                <tr>
                  <td colSpan={8}>
                    <div className="admin-empty-state">
                      <Users
                        size={28}
                        style={{ margin: "0 auto", color: "var(--admin-muted)" }}
                        aria-hidden="true"
                      />
                      <strong>
                        {users.length === 0
                          ? "Belum ada akun pengguna terdaftar"
                          : "Tidak ada pengguna yang cocok dengan filter"}
                      </strong>
                      <p>
                        {users.length === 0
                          ? "Tambahkan akun pengguna untuk memberikan akses ke SIPERFA-PNL."
                          : "Ubah kata kunci pencarian atau pilih peran lain."}
                      </p>
                      {users.length > 0 && hasActiveFilter ? (
                        <button
                          type="button"
                          onClick={resetFilters}
                          className="admin-btn admin-btn--secondary admin-btn--sm mt-3"
                        >
                          Hapus pencarian dan filter
                        </button>
                      ) : null}
                    </div>
                  </td>
                </tr>
              ) : null}
            </tbody>
          </table>
        </div>

        <p className="mt-3 text-xs text-[#737373]">
          Menampilkan {filteredUsers.length} dari {users.length} pengguna.
        </p>
        <div className="admin-pagination">
          <PaginationControls
            currentPage={currentPage}
            totalItems={filteredUsers.length}
            pageSize={pageSize}
            onPageChange={setPage}
            itemLabel="pengguna"
            variant="admin"
          />
        </div>
      </section>

      {/* MODAL TAMBAH DAN EDIT */}
      <dialog
        ref={formDialogRef}
        aria-labelledby="admin-user-form-title"
        className="admin-dialog"
        onCancel={(event) => {
          event.preventDefault();
          setModalOpen(false);
        }}
        onClose={() => setModalOpen(false)}
        onClick={(event) => {
          if (event.target === event.currentTarget) setModalOpen(false);
        }}
      >
        {modalOpen ? (
          <div className="admin-dialog__card admin-dialog__card--md">
            <div className="admin-dialog__header">
              <div>
                <h2 id="admin-user-form-title">
                  {editing ? "Edit Pengguna" : "Tambah Pengguna"}
                </h2>
                <p>Lengkapi informasi akun pengguna.</p>
              </div>

              <button
                type="button"
                onClick={() => setModalOpen(false)}
                aria-label="Tutup formulir pengguna"
                ref={formCloseRef}
                className="admin-icon-btn"
              >
                <X size={18} aria-hidden="true" />
              </button>
            </div>

            <form onSubmit={saveUser} style={{ display: "contents" }}>
              <div className="admin-dialog__body">
                <div className="admin-field">
                  <label htmlFor="admin-user-name">Nama Lengkap *</label>
                  <input
                    id="admin-user-name"
                    required
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    placeholder="Masukkan nama lengkap"
                    className="admin-input"
                  />
                </div>

                <div className="admin-field">
                  <label htmlFor="admin-user-email">Email *</label>
                  <input
                    id="admin-user-email"
                    required
                    type="email"
                    value={form.email}
                    onChange={(e) =>
                      setForm({ ...form, email: e.target.value })
                    }
                    placeholder="nama@pnl.ac.id"
                    className="admin-input"
                  />
                </div>

                <div className="admin-field">
                  <label htmlFor="admin-user-role">Role Pengguna *</label>
                  <select
                    id="admin-user-role"
                    required
                    value={form.role}
                    disabled={editing?.id === currentAdminId}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        role: e.target.value as UserRole,
                      })
                    }
                    className="admin-select"
                  >
                    {roleOptions.map((item) => (
                      <option key={item.value} value={item.value}>
                        {item.label}
                      </option>
                    ))}
                  </select>

                  {editing?.id === currentAdminId ? (
                    <p className="admin-field__hint" style={{ color: "#8f5c10" }}>
                      Role akun Admin yang sedang digunakan tidak dapat diubah.
                    </p>
                  ) : null}
                </div>

                <div className="admin-field">
                  <label
                    htmlFor="admin-user-password"
                    className="inline-flex items-center gap-1.5"
                  >
                    <KeyRound size={14} aria-hidden="true" />
                    {editing ? "Password Baru (Opsional)" : "Password *"}
                  </label>

                  <input
                    id="admin-user-password"
                    type="password"
                    required={!editing}
                    minLength={8}
                    autoComplete="new-password"
                    value={form.password}
                    onChange={(e) =>
                      setForm({ ...form, password: e.target.value })
                    }
                    placeholder={
                      editing
                        ? "Kosongkan jika tidak ingin mengubah password"
                        : "Minimal 8 karakter"
                    }
                    className="admin-input"
                  />

                  {editing ? (
                    <p className="admin-field__hint">
                      Password lama tidak ditampilkan. Isi hanya jika ingin
                      menggantinya.
                    </p>
                  ) : null}
                </div>

                {error ? (
                  <div className="admin-alert admin-alert--error" role="alert">
                    {error}
                  </div>
                ) : null}
              </div>

              <div className="admin-dialog__footer">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="admin-btn admin-btn--secondary"
                >
                  Batal
                </button>

                <button
                  disabled={loading}
                  type="submit"
                  className="admin-btn admin-btn--primary"
                >
                  {loading ? (
                    <RefreshCw size={14} className="animate-spin" aria-hidden="true" />
                  ) : null}
                  {loading
                    ? "Menyimpan..."
                    : editing
                      ? "Simpan Perubahan"
                      : "Tambah Pengguna"}
                </button>
              </div>
            </form>
          </div>
        ) : null}
      </dialog>

      {/* MODAL KONFIRMASI HAPUS */}
      <dialog
        ref={deleteDialogRef}
        aria-labelledby="admin-user-delete-title"
        aria-describedby="admin-user-delete-description"
        className="admin-dialog"
        onCancel={(event) => {
          event.preventDefault();
          setDeleteTarget(null);
        }}
        onClose={() => setDeleteTarget(null)}
        onClick={(event) => {
          if (event.target === event.currentTarget) setDeleteTarget(null);
        }}
      >
        {deleteTarget ? (
          <div className="admin-dialog__card admin-dialog__card--sm">
            <div className="admin-dialog__header">
              <div>
                <h2 id="admin-user-delete-title">
                  Hapus akun {deleteTarget.name}?
                </h2>
              </div>
            </div>
            <div className="admin-dialog__body">
              <p
                id="admin-user-delete-description"
                className="text-sm leading-6 text-[#263238]"
              >
                Akun yang masih memiliki riwayat tidak dapat dihapus. Tindakan
                ini tidak dapat dibatalkan.
              </p>
            </div>
            <div className="admin-dialog__footer">
              <button
                ref={cancelDeleteRef}
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="admin-btn admin-btn--secondary"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={() => void confirmDeleteUser()}
                disabled={deleting}
                className="admin-btn admin-btn--danger"
              >
                {deleting ? "Menghapus akun..." : "Hapus akun"}
              </button>
            </div>
          </div>
        ) : null}
      </dialog>
    </>
  );
}
