"use client";

import {
  ArrowLeft,
  FileText,
  Image as ImageIcon,
  MapPin,
  Send,
  Trash2,
  Video,
} from "lucide-react";
import Link from "next/link";
import {
  useEffect,
  useRef,
  useState,
  type ChangeEvent,
  type FormEvent,
} from "react";
import { validateClientMediaFile } from "@/lib/complaint-media-client";

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function formatFileSize(size: number) {
  return `${(size / (1024 * 1024)).toFixed(2)} MB`;
}

export type ComplaintCreateFormProps = {
  role?: "MAHASISWA" | "DOSEN";
  homeHref?: string;
  historyHref?: string;
  homeLabel?: string;
};

export default function ComplaintCreateForm({
  role = "MAHASISWA",
  homeHref = role === "DOSEN" ? "/dosen" : "/mahasiswa",
  historyHref = role === "DOSEN"
    ? "/dosen/pengaduan-saya"
    : "/mahasiswa/pengaduan-saya",
  homeLabel = "Ringkasan",
}: ComplaintCreateFormProps) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);
  const [photo, setPhoto] = useState<File | null>(null);
  const [photoPreview, setPhotoPreview] = useState("");
  const [video, setVideo] = useState<File | null>(null);
  const [videoPreview, setVideoPreview] = useState("");
  const photoInputRef = useRef<HTMLInputElement>(null);
  const videoInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!photo) {
      setPhotoPreview("");
      return;
    }

    const objectUrl = URL.createObjectURL(photo);
    setPhotoPreview(objectUrl);
    return () => URL.revokeObjectURL(objectUrl);
  }, [photo]);

  useEffect(() => {
    if (!video) {
      setVideoPreview("");
      return;
    }

    const objectUrl = URL.createObjectURL(video);
    setVideoPreview(objectUrl);
    return () => URL.revokeObjectURL(objectUrl);
  }, [video]);

  async function handlePhotoChange(event: ChangeEvent<HTMLInputElement>) {
    setError("");
    setSuccess(false);
    const input = event.currentTarget;
    const file = input.files?.[0] ?? null;

    if (!file) return;

    const validation = await validateClientMediaFile("image", file);
    if (!validation.ok) {
      setError(validation.message);
      setPhoto(null);
      input.value = "";
      return;
    }

    setPhoto(file);
  }

  async function handleVideoChange(event: ChangeEvent<HTMLInputElement>) {
    setError("");
    setSuccess(false);
    const input = event.currentTarget;
    const file = input.files?.[0] ?? null;

    if (!file) return;

    const validation = await validateClientMediaFile("video", file);
    if (!validation.ok) {
      setError(validation.message);
      setVideo(null);
      input.value = "";
      return;
    }

    setVideo(file);
  }

  function removePhoto() {
    setError("");
    setPhoto(null);
    if (photoInputRef.current) photoInputRef.current.value = "";
  }

  function removeVideo() {
    setError("");
    setVideo(null);
    if (videoInputRef.current) videoInputRef.current.value = "";
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (loading) return;

    setError("");
    setSuccess(false);
    const formElement = event.currentTarget;
    const formData = new FormData(formElement);
    const requiredTextFields = [
      { name: "title", label: "Judul pengaduan" },
      { name: "category", label: "Kategori pengaduan" },
      { name: "location", label: "Lokasi kejadian" },
      { name: "description", label: "Deskripsi pengaduan" },
    ];
    const blankField = requiredTextFields.find(({ name }) => {
      const value = formData.get(name);
      return typeof value !== "string" || value.trim().length === 0;
    });

    if (blankField) {
      setError(`${blankField.label} tidak boleh hanya berisi spasi.`);
      const input = formElement.elements.namedItem(blankField.name);
      if (input instanceof HTMLElement) input.focus();
      return;
    }

    const descriptionValue = String(formData.get("description") ?? "").trim();
    if (descriptionValue.length < 10) {
      setError("Deskripsi kerusakan minimal 10 karakter.");
      const input = formElement.elements.namedItem("description");
      if (input instanceof HTMLElement) input.focus();
      return;
    }

    setLoading(true);

    if (photo) formData.set("photo", photo);
    if (video) formData.set("video", video);

    try {
      const response = await fetch("/api/pengaduan", {
        method: "POST",
        credentials: "include",
        body: formData,
      });
      const result: unknown = await response.json();

      if (!response.ok) {
        const message =
          isRecord(result) && typeof result.message === "string"
            ? result.message
            : "Pengaduan belum dapat dikirim. Periksa kembali isian Anda.";
        setError(message);
        return;
      }

      if (
        !isRecord(result) ||
        typeof result.message !== "string" ||
        !isRecord(result.data) ||
        typeof result.data.id !== "string"
      ) {
        setError("Server belum mengonfirmasi penyimpanan pengaduan.");
        return;
      }

      formElement.reset();
      setPhoto(null);
      setVideo(null);
      if (photoInputRef.current) photoInputRef.current.value = "";
      if (videoInputRef.current) videoInputRef.current.value = "";
      setSuccess(true);
    } catch (requestError) {
      console.error("Gagal mengirim pengaduan:", requestError);
      setError("Tidak dapat terhubung ke server. Coba kirim kembali.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="student-form-page">
      <nav className="student-breadcrumb" aria-label="Breadcrumb">
        <ol>
          <li>
            <Link href={homeHref}>{homeLabel}</Link>
          </li>
          <li aria-current="page">Buat pengaduan</li>
        </ol>
      </nav>

      <header className="student-page-heading">
        <p className="student-eyebrow">Laporkan kendala fasilitas</p>
        <h1>Buat Pengaduan</h1>
        <p>
          {role === "DOSEN"
            ? "Laporkan kerusakan fasilitas ruang kelas, laboratorium, atau sarana kampus agar segera ditindaklanjuti."
            : "Jelaskan fasilitas yang bermasalah dan lokasi kejadian. Informasi yang jelas membantu petugas memahami laporanmu."}
        </p>
      </header>

      <form className="student-form" onSubmit={submit}>
        <div className="student-form__intro">
          <FileText size={19} aria-hidden="true" />
          <p>Informasi pengaduan</p>
        </div>

        <div className="student-field">
          <label htmlFor="complaint-title">Judul pengaduan</label>
          <input
            id="complaint-title"
            name="title"
            type="text"
            required
            maxLength={150}
            autoComplete="off"
            placeholder="Contoh: Proyektor tidak menyala"
            disabled={loading}
          />
        </div>

        <div className="student-field">
          <label htmlFor="complaint-category">Kategori kerusakan</label>
          <select
            id="complaint-category"
            name="category"
            required
            defaultValue=""
            disabled={loading}
          >
            <option value="" disabled>
              Pilih kategori
            </option>
            <option value="Elektronik">Elektronik</option>
            <option value="Kelistrikan">Kelistrikan</option>
            <option value="Pendingin ruangan">Pendingin ruangan</option>
            <option value="Furnitur">Furnitur</option>
            <option value="Jaringan internet">Jaringan internet</option>
            <option value="Lainnya">Lainnya</option>
          </select>
        </div>

        <div className="student-field">
          <label htmlFor="complaint-location">
            <MapPin size={15} aria-hidden="true" />
            Lokasi gedung atau fasilitas
          </label>
          <input
            id="complaint-location"
            name="location"
            type="text"
            required
            maxLength={200}
            autoComplete="off"
            placeholder="Contoh: Gedung JTI, Ruang 101"
            disabled={loading}
          />
        </div>

        <div className="student-field">
          <label htmlFor="complaint-priority">Prioritas</label>
          <select
            id="complaint-priority"
            name="priority"
            defaultValue="SEDANG"
            disabled={loading}
          >
            <option value="RENDAH">Rendah</option>
            <option value="SEDANG">Sedang</option>
            <option value="TINGGI">Tinggi</option>
            <option value="DARURAT">Darurat</option>
          </select>
          <p className="student-field__hint">
            Prioritas membantu menjelaskan urgensi, tetapi tidak menjanjikan
            waktu penanganan.
          </p>
        </div>

        <div className="student-field">
          <label htmlFor="complaint-description">Deskripsi kerusakan</label>
          <textarea
            id="complaint-description"
            name="description"
            required
            minLength={10}
            maxLength={5000}
            rows={6}
            placeholder="Jelaskan bagian yang bermasalah, kondisi yang terlihat, dan kapan masalah ditemukan."
            disabled={loading}
          />
          <p className="student-field__hint">
            Minimal 10 dan maksimal 5.000 karakter.
          </p>
        </div>

        <div className="student-form__media">
          <div className="student-form__media-heading">
            <h2>Bukti kerusakan awal</h2>
            <p>
              Foto dan video bersifat opsional dan tersimpan sebagai dokumentasi
              kondisi sebelum perbaikan.
            </p>
          </div>

          <div className="student-field">
            <label htmlFor="complaint-photo">
              <ImageIcon size={16} aria-hidden="true" />
              Foto kerusakan
            </label>
            <input
              ref={photoInputRef}
              id="complaint-photo"
              name="photo"
              type="file"
              accept="image/jpeg,image/png,image/webp"
              aria-describedby="complaint-photo-hint"
              onChange={(e) => void handlePhotoChange(e)}
              disabled={loading}
            />
            <p className="student-field__hint" id="complaint-photo-hint">
              JPG, PNG, atau WEBP · Maksimal 4 MB · Satu foto
            </p>
            {photo && photoPreview ? (
              <div className="student-file-preview">
                <img src={photoPreview} alt={`Pratinjau foto ${photo.name}`} />
                <div>
                  <strong>{photo.name}</strong>
                  <span>{formatFileSize(photo.size)} · Pratinjau lokal</span>
                </div>
                <button
                  type="button"
                  onClick={removePhoto}
                  disabled={loading}
                >
                  <Trash2 size={16} aria-hidden="true" />
                  Hapus foto
                </button>
              </div>
            ) : null}
          </div>

          <div className="student-field">
            <label htmlFor="complaint-video">
              <Video size={16} aria-hidden="true" />
              Video kerusakan
            </label>
            <input
              ref={videoInputRef}
              id="complaint-video"
              name="video"
              type="file"
              accept="video/mp4,video/quicktime,video/webm"
              aria-describedby="complaint-video-hint"
              onChange={(e) => void handleVideoChange(e)}
              disabled={loading}
            />
            <p className="student-field__hint" id="complaint-video-hint">
              MP4, MOV, atau WEBM · Maksimal 20 MB · Satu video
            </p>
            {video && videoPreview ? (
              <div className="student-file-preview student-file-preview--video">
                <video
                  controls
                  preload="metadata"
                  playsInline
                  src={videoPreview}
                >
                  Browser Anda tidak mendukung pemutaran video.
                </video>
                <div>
                  <strong>{video.name}</strong>
                  <span>{formatFileSize(video.size)} · Pratinjau lokal</span>
                </div>
                <button
                  type="button"
                  onClick={removeVideo}
                  disabled={loading}
                >
                  <Trash2 size={16} aria-hidden="true" />
                  Hapus video
                </button>
              </div>
            ) : null}
          </div>
        </div>

        <div
          className="student-form__error"
          role="alert"
          aria-live="assertive"
          aria-atomic="true"
        >
          {error}
        </div>
        <div
          className="student-form__success"
          role="status"
          aria-live="polite"
          aria-atomic="true"
        >
          {success ? (
            <>
              Pengaduan tersimpan. Anda dapat melihat pembaruannya di{" "}
              <Link href={historyHref}>Pengaduan Saya</Link>.
            </>
          ) : null}
        </div>

        <footer className="student-form__actions">
          <Link className="student-secondary-action" href={homeHref}>
            <ArrowLeft size={16} aria-hidden="true" />
            Kembali
          </Link>
          <button
            className="student-primary-action"
            type="submit"
            disabled={loading}
            aria-busy={loading}
          >
            <Send size={16} aria-hidden="true" />
            {loading ? "Mengirim pengaduan..." : "Kirim Pengaduan"}
          </button>
        </footer>
      </form>
    </div>
  );
}
