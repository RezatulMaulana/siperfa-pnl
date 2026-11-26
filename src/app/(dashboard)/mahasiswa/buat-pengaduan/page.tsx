
"use client";

import { useEffect, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import DashboardShell from "@/components/dashboard-shell";
import {
  Send,
  UploadCloud,
  Image as ImageIcon,
  X,
  FileText,
  MapPin,
  AlertCircle,
  CheckCircle2,
  ArrowLeft,
} from "lucide-react";

export default function BuatPengaduanPage() {
  const router = useRouter();

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [photo, setPhoto] = useState<File | null>(null);
  const [preview, setPreview] = useState("");
  const [video, setVideo] = useState<File | null>(null);
  const [videoPreview, setVideoPreview] = useState("");

  useEffect(() => {
    if (!photo) {
      setPreview("");
      return;
    }

    const objectUrl = URL.createObjectURL(photo);
    setPreview(objectUrl);

    return () => URL.revokeObjectURL(objectUrl);
  }, [photo]);

  function handlePhoto(file: File | null) {
    setError("");

    if (!file) {
      setPhoto(null);
      return;
    }

    const allowedTypes = [
      "image/jpeg",
      "image/png",
      "image/webp",
    ];

    if (!allowedTypes.includes(file.type)) {
      setError("Format foto harus JPG, PNG, atau WEBP.");
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      setError("Ukuran foto maksimal 5 MB.");
      return;
    }

    setPhoto(file);
  }

  useEffect(() => {
    if (!video) {
      setVideoPreview("");
      return;
    }

    const objectUrl = URL.createObjectURL(video);
    setVideoPreview(objectUrl);

    return () => URL.revokeObjectURL(objectUrl);
  }, [video]);

  function handleVideo(file: File | null) {
    setError("");

    if (!file) {
      setVideo(null);
      return;
    }

    if (!file.type.startsWith("video/")) {
      setError("Pilih file video yang valid.");
      return;
    }

    if (file.size > 50 * 1024 * 1024) {
      setError("Ukuran video maksimal 50 MB.");
      return;
    }

    setVideo(file);
  }
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();

    setLoading(true);
    setError("");
    setSuccess("");

    const formElement = e.currentTarget;
    const formData = new FormData(formElement);

    if (photo) {
      formData.set("photo", photo);
    }

    if (video) {
      formData.set("video", video);
    }

    try {
      const response = await fetch("/api/pengaduan", {
        method: "POST",
        credentials: "include",
        body: formData,
      });

      const result = await response.json();

      if (!response.ok) {
        setError(
          result.message || "Gagal mengirim pengaduan."
        );
        return;
      }

      setSuccess("Pengaduan berhasil dikirim dan tersimpan.");

      formElement.reset();
      setPhoto(null);
      setVideo(null);

      setTimeout(() => {
        router.push("/mahasiswa/pengaduan-saya");
        router.refresh();
      }, 1200);
    } catch {
      setError("Tidak dapat terhubung ke server.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <DashboardShell role="mahasiswa">
      <div className="page-head">
        <div>
          <div className="eyebrow">
            FORMULIR PELAPORAN
          </div>

          <h1>Buat Pengaduan</h1>

          <p>
            Laporkan kerusakan fasilitas kampus
            agar dapat segera ditangani.
          </p>
        </div>

        <a
          href="/mahasiswa"
          className="btn secondary"
        >
          <ArrowLeft size={15} />
          Kembali
        </a>
      </div>

      <section
        className="panel"
        style={{
          maxWidth: 900,
          margin: "0 auto",
          padding: 25,
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 12,
            marginBottom: 22,
          }}
        >
          <div
            style={{
              width: 43,
              height: 43,
              borderRadius: 12,
              background: "#edf3ff",
              color: "#2463eb",
              display: "grid",
              placeItems: "center",
            }}
          >
            <FileText size={22} />
          </div>

          <div>
            <h2>Informasi Kerusakan</h2>
            <div className="panel-sub" style={{ margin: 0 }}>
              Lengkapi informasi berikut dengan benar.
            </div>
          </div>
        </div>

        <form onSubmit={submit}>
          <div className="form-grid">
            <div className="field">
              <label>Judul Pengaduan *</label>
              <input
                name="title"
                required
                maxLength={150}
                placeholder="Contoh: Proyektor Ruang 101 Rusak"
              />
            </div>

            <div className="field">
              <label>Kategori Kerusakan *</label>
              <select
                name="category"
                required
                defaultValue=""
              >
                <option value="">Pilih kategori</option>
                <option value="Elektronik">Elektronik</option>
                <option value="Kelistrikan">Kelistrikan</option>
                <option value="Pendingin ruangan">
                  Pendingin ruangan
                </option>
                <option value="Furnitur">Furnitur</option>
                <option value="Jaringan internet">
                  Jaringan internet
                </option>
                <option value="Lainnya">Lainnya</option>
              </select>
            </div>

            <div className="field">
              <label>
                <MapPin
                  size={13}
                  style={{
                    display: "inline",
                    marginRight: 5,
                  }}
                />
                Lokasi Kerusakan *
              </label>

              <input
                name="location"
                required
                maxLength={150}
                placeholder="Contoh: Gedung JTI, Ruang 101"
              />
            </div>

            <div className="field">
              <label>Tingkat Prioritas</label>

              <select
                name="priority"
                defaultValue="SEDANG"
              >
                <option value="RENDAH">Rendah</option>
                <option value="SEDANG">Sedang</option>
                <option value="TINGGI">Tinggi</option>
                <option value="DARURAT">Darurat</option>
              </select>
            </div>

            <div className="field full">
              <label>Deskripsi Kerusakan *</label>

              <textarea
                name="description"
                required
                maxLength={3000}
                minLength={10}
                placeholder="Jelaskan kondisi kerusakan, kapan terjadi, bagian yang rusak, dan informasi pendukung lainnya..."
                style={{
                  minHeight: 140,
                  lineHeight: 1.7,
                }}
              />

              <small>
                Minimal 10 karakter dan maksimal 3.000 karakter.
              </small>
            </div>

            <div className="field full">
              <label>Foto Bukti Kerusakan (Opsional)</label>

              {!preview ? (
                <label
                  style={{
                    border: "2px dashed #cbd8e9",
                    borderRadius: 13,
                    padding: "30px 15px",
                    background: "#f8faff",
                    textAlign: "center",
                    color: "#718096",
                    cursor: "pointer",
                    display: "block",
                  }}
                >
                  <UploadCloud
                    size={34}
                    color="#2463eb"
                    style={{ margin: "0 auto 10px" }}
                  />

                  <strong
                    style={{
                      display: "block",
                      color: "#2463eb",
                      fontSize: 13,
                    }}
                  >
                    Klik untuk memilih foto
                  </strong>

                  <small>
                    JPG, PNG, WEBP Â· Maksimal 5 MB
                  </small>

                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    style={{ display: "none" }}
                    onChange={(e) =>
                      handlePhoto(e.target.files?.[0] || null)
                    }
                  />
                </label>
              ) : (
                <div
                  style={{
                    border: "1px solid #dfe6ef",
                    borderRadius: 12,
                    padding: 14,
                    background: "#f8faff",
                  }}
                >
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      gap: 10,
                      marginBottom: 12,
                    }}
                  >
                    <span
                      style={{
                        fontSize: 12,
                        fontWeight: 700,
                        color: "#2463eb",
                      }}
                    >
                      <ImageIcon
                        size={15}
                        style={{
                          display: "inline",
                          marginRight: 6,
                          verticalAlign: "middle",
                        }}
                      />
                      Preview Foto
                    </span>

                    <button
                      type="button"
                      onClick={() => setPhoto(null)}
                      className="btn secondary"
                    >
                      <X size={14} />
                      Hapus Foto
                    </button>
                  </div>

                  <img
                    src={preview}
                    alt="Preview foto kerusakan"
                    style={{
                      width: "100%",
                      maxHeight: 300,
                      objectFit: "contain",
                      borderRadius: 9,
                      background: "#e9eef5",
                    }}
                  />

                  <p
                    style={{
                      fontSize: 11,
                      color: "#718096",
                      marginBottom: 0,
                      wordBreak: "break-word",
                    }}
                  >
                    {photo?.name} Â·{" "}
                    {photo
                      ? (photo.size / (1024 * 1024)).toFixed(2)
                      : "0"}{" "}
                    MB
                  </p>
                </div>
              )}
            </div>
          </div>

          <div className="field full">
            <label>Video Bukti Kerusakan (Opsional)</label>

            {!videoPreview ? (
              <label
                style={{
                  border: "2px dashed #cbd8e9",
                  borderRadius: 13,
                  padding: "24px 15px",
                  background: "#f8faff",
                  textAlign: "center",
                  color: "#718096",
                  cursor: "pointer",
                  display: "block",
                }}
              >
                <strong
                  style={{
                    display: "block",
                    color: "#2463eb",
                    fontSize: 13,
                  }}
                >
                  Rekam atau pilih video
                </strong>
                <small>Video maksimal 50 MB</small>
                <input
                  type="file"
                  accept="video/*"
                  capture="environment"
                  style={{ display: "none" }}
                  onChange={(e) =>
                    handleVideo(e.target.files?.[0] || null)
                  }
                />
              </label>
            ) : (
              <div
                style={{
                  border: "1px solid #dfe6ef",
                  borderRadius: 12,
                  padding: 14,
                  background: "#f8faff",
                }}
              >
                <button
                  type="button"
                  onClick={() => setVideo(null)}
                  className="btn secondary"
                  style={{ marginBottom: 12 }}
                >
                  Hapus Video
                </button>

                <video
                  src={videoPreview}
                  controls
                  style={{
                    width: "100%",
                    maxHeight: 300,
                    borderRadius: 9,
                    background: "#e9eef5",
                  }}
                />

                <p style={{ fontSize: 11, color: "#718096" }}>
                  {video?.name} ·{" "}
                  {video
                    ? (video.size / (1024 * 1024)).toFixed(2)
                    : "0"}{" "}
                  MB
                </p>
              </div>
            )}
          </div>

          {error && (
            <div
              style={{
                background: "#fff0f0",
                border: "1px solid #ffd4d4",
                color: "#c33b3b",
                padding: 12,
                borderRadius: 9,
                marginBottom: 15,
                fontSize: 12,
              }}
            >
              <AlertCircle
                size={15}
                style={{
                  display: "inline",
                  marginRight: 7,
                  verticalAlign: "middle",
                }}
              />
              {error}
            </div>
          )}

          {success && (
            <div
              style={{
                background: "#eaf9f0",
                border: "1px solid #c6efd5",
                color: "#16834d",
                padding: 12,
                borderRadius: 9,
                marginBottom: 15,
                fontSize: 12,
              }}
            >
              <CheckCircle2
                size={15}
                style={{
                  display: "inline",
                  marginRight: 7,
                  verticalAlign: "middle",
                }}
              />
              {success}
            </div>
          )}

          <div
            style={{
              display: "flex",
              justifyContent: "flex-end",
              gap: 10,
              borderTop: "1px solid #edf1f6",
              paddingTop: 20,
              marginTop: 10,
            }}
          >
            <a
              href="/mahasiswa"
              className="btn secondary"
            >
              Batal
            </a>

            <button
              className="btn"
              type="submit"
              disabled={loading}
              style={{
                opacity: loading ? 0.65 : 1,
                cursor: loading ? "not-allowed" : "pointer",
              }}
            >
              <Send size={15} />
              {loading ? "Mengirim Pengaduan..." : "Kirim Pengaduan"}
            </button>
          </div>
        </form>
      </section>
    </DashboardShell>
  );
}





