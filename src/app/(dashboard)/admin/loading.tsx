export default function AdminLoading() {
  return (
    <div
      className="admin-loading"
      id="admin-loading"
      role="status"
      aria-label="Memuat halaman administrasi"
    >
      <span className="admin-loading__bar" aria-hidden="true" />
      <span className="admin-loading__bar" aria-hidden="true" />
      <span className="admin-loading__bar" aria-hidden="true" />
      <span className="admin-visually-hidden">Memuat halaman administrasi...</span>
    </div>
  );
}
