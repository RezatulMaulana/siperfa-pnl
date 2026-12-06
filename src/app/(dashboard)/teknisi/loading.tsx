export default function TechnicianLoading() {
  return (
    <div className="teknisi-loading" role="status" aria-busy="true">
      <span className="teknisi-visually-hidden">
        Memuat ruang kerja teknisi...
      </span>
      <div className="teknisi-loading__bar" />
      <div className="teknisi-loading__bar" />
      <div className="teknisi-loading__bar" />
    </div>
  );
}
