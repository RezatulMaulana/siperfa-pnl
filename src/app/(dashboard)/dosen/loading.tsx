export default function DosenLoading() {
  return (
    <div className="dosen-loading" role="status" aria-busy="true">
      <span className="dosen-visually-hidden">Memuat dashboard dosen...</span>
      <div className="dosen-loading__bar" />
      <div className="dosen-loading__bar" />
      <div className="dosen-loading__bar" />
    </div>
  );
}
