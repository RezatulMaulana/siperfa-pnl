
"use client";

import { useMemo, useState } from "react";
import {
  Search,
  Plus,
  Pencil,
  Trash2,
  Users,
  ShieldCheck,
  GraduationCap,
  UserRound,
  Wrench,
  X,
  CheckCircle2,
  AlertTriangle,
  RefreshCw,
  Filter,
  Mail,
  CalendarDays,
  ClipboardList,
  KeyRound,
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
  return (
    roleOptions.find((item) => item.value === role)?.label ?? role
  );
}

function roleStyle(role: string) {
  switch (role) {
    case "ADMIN":
      return "bg-purple-100 text-purple-700";
    case "DOSEN":
      return "bg-blue-100 text-blue-700";
    case "TEKNISI":
      return "bg-orange-100 text-orange-700";
    default:
      return "bg-green-100 text-green-700";
  }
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

export default function UserManager({
  initialUsers,
  currentAdminId,
}: Props) {
  const [users, setUsers] = useState<UserData[]>(initialUsers);
  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState("SEMUA");

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<UserData | null>(null);

  const [form, setForm] = useState(emptyForm);
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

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

      const matchRole =
        roleFilter === "SEMUA" || user.role === roleFilter;

      return matchSearch && matchRole;
    });
  }, [users, search, roleFilter]);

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
      setError(
        err instanceof Error ? err.message : "Terjadi kesalahan."
      );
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
            user.id === editing.id
              ? result.user
              : user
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
      setError(
        err instanceof Error ? err.message : "Terjadi kesalahan."
      );
    } finally {
      setLoading(false);
    }
  }

  async function deleteUser(user: UserData) {
    if (user.id === currentAdminId) {
      setError("Anda tidak dapat menghapus akun sendiri.");
      return;
    }

    const confirmed = window.confirm(
      `Apakah Anda yakin ingin menghapus akun "${user.name}"?\n\nData pengguna yang masih memiliki riwayat tidak dapat dihapus.`
    );

    if (!confirmed) return;

    setError("");
    setMessage("");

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
        throw new Error(
          result.message || "Gagal menghapus pengguna."
        );
      }

      setUsers((current) =>
        current.filter((item) => item.id !== user.id)
      );

      setMessage(result.message || "Pengguna berhasil dihapus.");
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Terjadi kesalahan."
      );
    }
  }

  function resetFilters() {
    setSearch("");
    setRoleFilter("SEMUA");
  }

  return (
    <div className="space-y-6">
      {/* NOTIFIKASI */}
      {message && (
        <div className="flex items-center gap-2 rounded-xl border border-green-200 bg-green-50 p-4 text-sm text-green-700">
          <CheckCircle2 size={18} className="shrink-0" />
          <span>{message}</span>
          <button
            className="ml-auto"
            onClick={() => setMessage("")}
            aria-label="Tutup notifikasi"
          >
            <X size={16} />
          </button>
        </div>
      )}

      {error && (
        <div className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          <AlertTriangle size={18} className="shrink-0" />
          <span>{error}</span>
          <button
            className="ml-auto"
            onClick={() => setError("")}
            aria-label="Tutup pesan kesalahan"
          >
            <X size={16} />
          </button>
        </div>
      )}

      {/* STATISTIK */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-5">
        <StatCard
          title="Total Pengguna"
          value={stats.total}
          icon={<Users size={22} />}
          color="blue"
        />

        <StatCard
          title="Administrator"
          value={stats.admin}
          icon={<ShieldCheck size={22} />}
          color="purple"
        />

        <StatCard
          title="Mahasiswa"
          value={stats.mahasiswa}
          icon={<GraduationCap size={22} />}
          color="green"
        />

        <StatCard
          title="Dosen"
          value={stats.dosen}
          icon={<UserRound size={22} />}
          color="blue"
        />

        <StatCard
          title="Teknisi"
          value={stats.teknisi}
          icon={<Wrench size={22} />}
          color="orange"
        />
      </div>

      {/* REKAP ROLE */}
      <section className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm">
        <div className="mb-5 flex items-center gap-3">
          <div className="rounded-xl bg-blue-50 p-2.5 text-blue-600">
            <Users size={21} />
          </div>

          <div>
            <h3 className="font-bold text-gray-800">
              Rekapitulasi Pengguna
            </h3>
            <p className="text-xs text-gray-500">
              Jumlah akun berdasarkan hak akses masing-masing.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {roleStats.map((item) => (
            <button
              key={item.value}
              type="button"
              onClick={() =>
                setRoleFilter(
                  roleFilter === item.value ? "SEMUA" : item.value
                )
              }
              className={`rounded-xl border p-4 text-left transition ${
                roleFilter === item.value
                  ? "border-blue-400 bg-blue-50"
                  : "border-gray-100 bg-gray-50 hover:border-blue-200 hover:bg-blue-50"
              }`}
            >
              <p className="text-xs text-gray-500">{item.label}</p>
              <p className="mt-2 text-2xl font-bold text-gray-800">
                {item.total}
              </p>
              <p className="mt-1 text-[11px] text-gray-400">
                Akun terdaftar
              </p>
            </button>
          ))}
        </div>
      </section>

      {/* DAFTAR PENGGUNA */}
      <section className="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm">
        <div className="flex flex-col justify-between gap-4 border-b border-gray-100 p-5 md:flex-row md:items-center">
          <div>
            <h2 className="text-lg font-bold text-gray-800">
              Daftar Pengguna
            </h2>
            <p className="mt-1 text-sm text-gray-500">
              Kelola akun dan hak akses pengguna SIPERFA-PNL.
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              onClick={refreshUsers}
              disabled={refreshing}
              className="inline-flex items-center justify-center gap-2 rounded-xl border border-gray-200 px-4 py-2.5 text-sm font-semibold text-gray-600 hover:bg-gray-50 disabled:opacity-50"
            >
              <RefreshCw
                size={16}
                className={refreshing ? "animate-spin" : ""}
              />
              Perbarui
            </button>

            <button
              onClick={openAdd}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-700"
            >
              <Plus size={17} />
              Tambah Pengguna
            </button>
          </div>
        </div>

        {/* PENCARIAN DAN FILTER */}
        <div className="grid grid-cols-1 gap-3 p-5 md:grid-cols-3">
          <div className="relative md:col-span-2">
            <Search
              size={18}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
            />

            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari nama, email, atau ID pengguna..."
              className="w-full rounded-xl border border-gray-200 py-2.5 pl-10 pr-4 text-sm outline-none focus:border-blue-500"
            />
          </div>

          <select
            value={roleFilter}
            onChange={(e) => setRoleFilter(e.target.value)}
            className="rounded-xl border border-gray-200 px-4 py-2.5 text-sm outline-none focus:border-blue-500"
          >
            <option value="SEMUA">Semua Role</option>
            {roleOptions.map((item) => (
              <option key={item.value} value={item.value}>
                {item.label}
              </option>
            ))}
          </select>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 px-5 pb-4">
          <div className="flex items-center gap-2 text-xs text-gray-500">
            <Filter size={14} />
            <span>Filter role:</span>
            <span className="font-semibold text-gray-700">
              {roleFilter === "SEMUA"
                ? "Semua Pengguna"
                : roleLabel(roleFilter)}
            </span>
          </div>

          <button
            onClick={resetFilters}
            className="text-xs font-semibold text-blue-600 hover:text-blue-800"
          >
            Reset Filter
          </button>
        </div>

        {/* TABEL */}
        <div className="overflow-x-auto">
          <table className="w-full min-w-[950px] text-left text-sm">
            <thead className="bg-gray-50 text-xs uppercase text-gray-500">
              <tr>
                <th className="px-5 py-4">No.</th>
                <th className="px-5 py-4">Nama Pengguna</th>
                <th className="px-5 py-4">Email</th>
                <th className="px-5 py-4">Role</th>
                <th className="px-5 py-4">Aktivitas</th>
                <th className="px-5 py-4">Terdaftar</th>
                <th className="px-5 py-4">Status</th>
                <th className="px-5 py-4">Aksi</th>
              </tr>
            </thead>

            <tbody className="divide-y divide-gray-100">
              {filteredUsers.map((user, index) => (
                <tr key={user.id} className="hover:bg-gray-50">
                  <td className="px-5 py-4 text-gray-500">
                    {index + 1}
                  </td>

                  <td className="px-5 py-4">
                    <div className="font-semibold text-gray-800">
                      {user.name}
                    </div>
                    <div className="mt-1 max-w-[180px] truncate text-[11px] text-gray-400">
                      ID: {user.id}
                    </div>
                  </td>

                  <td className="px-5 py-4 text-gray-600">
                    <div className="flex items-center gap-2">
                      <Mail size={14} className="text-gray-400" />
                      {user.email}
                    </div>
                  </td>

                  <td className="px-5 py-4">
                    <span
                      className={`inline-flex rounded-full px-3 py-1 text-xs font-semibold ${roleStyle(
                        user.role
                      )}`}
                    >
                      {roleLabel(user.role)}
                    </span>
                  </td>

                  <td className="px-5 py-4 text-gray-600">
                    <div className="flex items-center gap-2">
                      <ClipboardList
                        size={15}
                        className="text-gray-400"
                      />
                      {getTotalActivity(user)}
                    </div>
                  </td>

                  <td className="px-5 py-4 text-xs text-gray-500">
                    {formatDate(user.createdAt)}
                  </td>

                  <td className="px-5 py-4">
                    <span className="inline-flex rounded-full bg-green-100 px-3 py-1 text-xs font-semibold text-green-700">
                      Aktif
                    </span>
                  </td>

                  <td className="px-5 py-4">
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => openEdit(user)}
                        title="Edit pengguna"
                        className="rounded-lg border border-blue-200 p-2 text-blue-600 hover:bg-blue-50"
                      >
                        <Pencil size={15} />
                      </button>

                      <button
                        onClick={() => deleteUser(user)}
                        disabled={user.id === currentAdminId}
                        title={
                          user.id === currentAdminId
                            ? "Tidak dapat menghapus akun sendiri"
                            : "Hapus pengguna"
                        }
                        className="rounded-lg border border-red-200 p-2 text-red-600 hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-30"
                      >
                        <Trash2 size={15} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}

              {filteredUsers.length === 0 && (
                <tr>
                  <td
                    colSpan={8}
                    className="px-5 py-12 text-center text-gray-500"
                  >
                    <Users
                      size={32}
                      className="mx-auto mb-3 text-gray-300"
                    />
                    Tidak ada pengguna yang ditemukan.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        <div className="border-t border-gray-100 px-5 py-4 text-xs text-gray-500">
          Menampilkan {filteredUsers.length} dari {users.length} pengguna.
        </div>
      </section>

      {/* MODAL TAMBAH DAN EDIT */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/40 p-4">
          <div className="my-5 w-full max-w-lg rounded-2xl bg-white shadow-xl">
            <div className="flex items-center justify-between border-b p-5">
              <div>
                <h3 className="text-lg font-bold text-gray-800">
                  {editing ? "Edit Pengguna" : "Tambah Pengguna"}
                </h3>
                <p className="text-sm text-gray-500">
                  Lengkapi informasi akun pengguna.
                </p>
              </div>

              <button
                onClick={() => setModalOpen(false)}
                className="rounded-lg p-2 text-gray-500 hover:bg-gray-100"
              >
                <X size={19} />
              </button>
            </div>

            <form onSubmit={saveUser} className="space-y-4 p-5">
              <div>
                <label className="mb-1.5 block text-sm font-medium text-gray-700">
                  Nama Lengkap *
                </label>
                <input
                  required
                  value={form.name}
                  onChange={(e) =>
                    setForm({ ...form, name: e.target.value })
                  }
                  placeholder="Masukkan nama lengkap"
                  className="w-full rounded-xl border border-gray-200 px-4 py-3 text-sm outline-none focus:border-blue-500"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-sm font-medium text-gray-700">
                  Email *
                </label>
                <input
                  required
                  type="email"
                  value={form.email}
                  onChange={(e) =>
                    setForm({ ...form, email: e.target.value })
                  }
                  placeholder="nama@pnl.ac.id"
                  className="w-full rounded-xl border border-gray-200 px-4 py-3 text-sm outline-none focus:border-blue-500"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-sm font-medium text-gray-700">
                  Role Pengguna *
                </label>
                <select
                  required
                  value={form.role}
                  disabled={editing?.id === currentAdminId}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      role: e.target.value as UserRole,
                    })
                  }
                  className="w-full rounded-xl border border-gray-200 px-4 py-3 text-sm outline-none focus:border-blue-500 disabled:bg-gray-100"
                >
                  {roleOptions.map((item) => (
                    <option key={item.value} value={item.value}>
                      {item.label}
                    </option>
                  ))}
                </select>

                {editing?.id === currentAdminId && (
                  <p className="mt-1 text-xs text-orange-600">
                    Role akun Admin yang sedang digunakan tidak dapat diubah.
                  </p>
                )}
              </div>

              <div>
                <label className="mb-1.5 flex items-center gap-2 text-sm font-medium text-gray-700">
                  <KeyRound size={15} />
                  {editing
                    ? "Password Baru (Opsional)"
                    : "Password *"}
                </label>

                <input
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
                  className="w-full rounded-xl border border-gray-200 px-4 py-3 text-sm outline-none focus:border-blue-500"
                />

                {editing && (
                  <p className="mt-1 text-xs text-gray-400">
                    Password lama tidak ditampilkan. Isi hanya jika ingin menggantinya.
                  </p>
                )}
              </div>

              {error && (
                <div className="rounded-lg bg-red-50 p-3 text-sm text-red-700">
                  {error}
                </div>
              )}

              <div className="flex justify-end gap-3 border-t pt-4">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="rounded-xl border border-gray-200 px-4 py-2.5 text-sm font-medium text-gray-600 hover:bg-gray-50"
                >
                  Batal
                </button>

                <button
                  disabled={loading}
                  type="submit"
                  className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
                >
                  {loading && (
                    <RefreshCw size={15} className="animate-spin" />
                  )}
                  {loading
                    ? "Menyimpan..."
                    : editing
                      ? "Simpan Perubahan"
                      : "Tambah Pengguna"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

function StatCard({
  title,
  value,
  icon,
  color,
}: {
  title: string;
  value: number;
  icon: React.ReactNode;
  color: "blue" | "green" | "purple" | "orange";
}) {
  const colorClasses = {
    blue: "bg-blue-50 text-blue-600",
    green: "bg-green-50 text-green-600",
    purple: "bg-purple-50 text-purple-600",
    orange: "bg-orange-50 text-orange-600",
  };

  return (
    <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm text-gray-500">{title}</p>
          <p className="mt-2 text-3xl font-bold text-gray-800">
            {value}
          </p>
        </div>

        <div className={`rounded-xl p-3 ${colorClasses[color]}`}>
          {icon}
        </div>
      </div>
    </div>
  );
}
