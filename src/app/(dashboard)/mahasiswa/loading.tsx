export default function MahasiswaLoading() {
  return (
    <div className="student-loading" role="status">
      <span className="student-visually-hidden">Memuat dashboard mahasiswa...</span>
      <div className="student-loading__line student-loading__line--title" />
      <div className="student-loading__line student-loading__line--summary" />
      <div className="student-loading__line student-loading__line--list" />
    </div>
  );
}
