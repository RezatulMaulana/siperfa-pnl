"use client";

import { useRef, useState } from "react";

type MigrationResult = {
  file: string;
  status: string;
};

const MAX_FILES = 5;
const MAX_PHOTO_BYTES = 4 * 1024 * 1024;
const ALLOWED_TYPES = new Set(["image/jpeg", "image/png", "image/webp"]);

export default function MigratePhotosForm() {
  const inputRef = useRef<HTMLInputElement>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [results, setResults] = useState<MigrationResult[]>([]);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (loading) return;

    setError("");
    setResults([]);

    const files = Array.from(inputRef.current?.files ?? []);

    if (files.length === 0) {
      setError("Pilih minimal satu foto untuk dipindahkan.");
      return;
    }

    if (files.length > MAX_FILES) {
      setError(`Maksimal ${MAX_FILES} foto per proses migrasi.`);
      return;
    }

    for (const file of files) {
      if (!ALLOWED_TYPES.has(file.type)) {
        setError(
          `Format file "${file.name}" tidak didukung. Gunakan JPG, PNG, atau WEBP.`
        );
        return;
      }

      if (file.size > MAX_PHOTO_BYTES) {
        setError(`Ukuran file "${file.name}" melebihi batas 4 MB.`);
        return;
      }
    }

    const formData = new FormData();
    for (const file of files) {
      formData.append("photos", file);
    }

    setLoading(true);

    try {
      const response = await fetch("/api/admin/migrate-photos", {
        method: "POST",
        body: formData,
      });

      const payload = (await response.json()) as {
        message?: string;
        results?: MigrationResult[];
      };

      if (!response.ok) {
        throw new Error(payload.message || "Gagal memindahkan foto.");
      }

      setResults(Array.isArray(payload.results) ? payload.results : []);

      if (inputRef.current) {
        inputRef.current.value = "";
      }
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Terjadi kesalahan saat memindahkan foto."
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="max-w-xl space-y-4">
      <form
        onSubmit={(event) => void handleSubmit(event)}
        className="admin-panel space-y-4"
      >
        <div className="admin-field">
          <label htmlFor="migrate-photos-input">
            Pilih lima foto lama dari folder public/uploads
          </label>
          <input
            id="migrate-photos-input"
            ref={inputRef}
            type="file"
            name="photos"
            accept="image/jpeg,image/png,image/webp"
            multiple
            required
            disabled={loading}
            className="admin-input"
            style={{ padding: "8px 10px" }}
          />
          <p className="admin-field__hint">
            Format didukung: JPG, PNG, WEBP. Maksimal {MAX_FILES} file, 4 MB
            per file.
          </p>
        </div>

        <button
          type="submit"
          disabled={loading}
          aria-busy={loading}
          className="admin-btn admin-btn--primary"
        >
          {loading ? "Memindahkan Foto..." : "Pindahkan Foto ke Storage"}
        </button>
      </form>

      {error ? (
        <div className="admin-alert admin-alert--error" role="alert">
          {error}
        </div>
      ) : null}

      {results.length > 0 ? (
        <section className="admin-panel" aria-live="polite">
          <div className="admin-panel__head">
            <h2>Hasil Migrasi Foto</h2>
          </div>
          <ul className="space-y-2 text-sm">
            {results.map((item, index) => (
              <li
                key={`${item.file}-${index}`}
                className="flex items-center justify-between gap-4 pb-2 last:border-0 last:pb-0"
                style={{ borderBottom: "1px solid var(--admin-border)" }}
              >
                <span className="truncate font-medium text-[#263238]">
                  {item.file}
                </span>
                <span className="admin-badge admin-badge--info shrink-0">
                  {item.status}
                </span>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </div>
  );
}
