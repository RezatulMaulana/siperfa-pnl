"use client";

import { CalendarDays, Camera, Clock, ImageIcon, User, Video } from "lucide-react";

export type ComparisonMediaItem = {
  id: string;
  mediaType: "PHOTO" | "VIDEO";
  stage: "BEFORE" | "AFTER";
  url: string;
  mimeType: string | null;
  originalName: string;
  sizeBytes: number | null;
  caption: string | null;
  createdAt: string;
  uploadedById?: string | null;
  uploadedByName: string | null;
  uploadedByRole: string | null;
};

const ROLE_LABELS: Record<string, string> = {
  MAHASISWA: "Mahasiswa",
  DOSEN: "Dosen",
  TEKNISI: "Teknisi",
  ADMIN: "Administrator",
};

function formatDateTime(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "-";

  return new Intl.DateTimeFormat("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "Asia/Jakarta",
  }).format(date);
}

function formatRole(role: string | null) {
  if (!role) return "";
  return ROLE_LABELS[role] ?? role;
}

function StageColumn({
  badgeLabel,
  badgeTone,
  heading,
  items,
  fallbackDate,
  fallbackUploaderName,
  fallbackUploaderRole,
  emptyTitle,
  emptyDescription,
  complaintTitle,
}: {
  badgeLabel: "SEBELUM" | "SESUDAH";
  badgeTone: "before" | "after";
  heading: string;
  items: ComparisonMediaItem[];
  fallbackDate?: string;
  fallbackUploaderName?: string | null;
  fallbackUploaderRole?: string | null;
  emptyTitle: string;
  emptyDescription: string;
  complaintTitle: string;
}) {
  const photos = items.filter((item) => item.mediaType === "PHOTO");
  const videos = items.filter((item) => item.mediaType === "VIDEO");
  const latestItem = items.length > 0 ? items[items.length - 1] : null;
  const documentedAt = latestItem?.createdAt ?? fallbackDate;
  const uploaderName = latestItem?.uploadedByName ?? fallbackUploaderName ?? null;
  const uploaderRole = latestItem?.uploadedByRole ?? fallbackUploaderRole ?? null;
  const captions = Array.from(
    new Set(
      items
        .map((item) => item.caption?.trim())
        .filter((value): value is string => Boolean(value))
    )
  );

  const badgeClasses =
    badgeTone === "before"
      ? "border-amber-300 bg-amber-50 text-amber-900"
      : "border-emerald-300 bg-emerald-50 text-emerald-900";

  return (
    <div className="flex min-w-0 flex-col rounded-xl border border-slate-200 bg-white p-4">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
        <div className="flex items-center gap-2">
          <span
            className={`inline-flex items-center rounded-md border px-2.5 py-0.5 text-[11px] font-bold tracking-wider ${badgeClasses}`}
          >
            {badgeLabel}
          </span>
          <h4 className="m-0 text-sm font-bold text-[#17243a]">{heading}</h4>
        </div>
        <span className="text-[11px] text-slate-500">
          {items.length > 0
            ? `${photos.length} foto${videos.length > 0 ? ` · ${videos.length} video` : ""}`
            : "Belum tersedia"}
        </span>
      </div>

      {items.length === 0 ? (
        <div className="flex flex-1 flex-col items-center justify-center rounded-lg border border-dashed border-slate-200 bg-slate-50/70 px-4 py-8 text-center">
          <Camera size={24} className="mb-2 text-slate-400" aria-hidden="true" />
          <p className="m-0 text-xs font-semibold text-slate-700">
            {emptyTitle}
          </p>
          <p className="mt-1 mb-0 max-w-xs text-xs leading-relaxed text-slate-500">
            {emptyDescription}
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {photos.length > 0 ? (
            <div className="space-y-2">
              {photos.map((photo, index) => (
                <figure key={photo.id} className="m-0 space-y-1.5">
                  <a
                    href={photo.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="block overflow-hidden rounded-lg border border-slate-200 bg-slate-50"
                  >
                    <img
                      src={photo.url}
                      alt={`${badgeLabel === "SEBELUM" ? "Foto sebelum perbaikan" : "Foto setelah perbaikan"} ${index + 1} untuk ${complaintTitle}`}
                      loading="lazy"
                      decoding="async"
                      className="max-h-60 w-full object-contain"
                    />
                  </a>
                  <figcaption className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500">
                    <span className="inline-flex items-center gap-1">
                      <ImageIcon size={12} aria-hidden="true" />
                      {photo.originalName || `Foto ${index + 1}`}
                    </span>
                    <time dateTime={photo.createdAt}>
                      {formatDateTime(photo.createdAt)}
                    </time>
                  </figcaption>
                </figure>
              ))}
            </div>
          ) : null}

          {videos.length > 0 ? (
            <div className="space-y-2">
              {videos.map((video, index) => (
                <figure key={video.id} className="m-0 space-y-1.5">
                  <video
                    controls
                    preload="none"
                    playsInline
                    className="max-h-60 w-full rounded-lg border border-slate-200 bg-slate-900"
                  >
                    <source src={video.url} />
                    Browser Anda tidak mendukung pemutaran video.
                  </video>
                  <figcaption className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500">
                    <span className="inline-flex items-center gap-1">
                      <Video size={12} aria-hidden="true" />
                      {video.originalName || `Video ${index + 1}`}
                    </span>
                    <time dateTime={video.createdAt}>
                      {formatDateTime(video.createdAt)}
                    </time>
                  </figcaption>
                </figure>
              ))}
            </div>
          ) : null}

          <div className="space-y-1.5 rounded-lg bg-slate-50 p-3 text-xs text-slate-600">
            {captions.length > 0 ? (
              <p className="m-0 whitespace-pre-wrap leading-relaxed text-slate-700">
                <strong className="font-semibold text-[#17243a]">
                  Keterangan:{" "}
                </strong>
                {captions.join(" · ")}
              </p>
            ) : null}

            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-slate-500">
              {documentedAt ? (
                <span className="inline-flex items-center gap-1">
                  <CalendarDays size={12} aria-hidden="true" />
                  {formatDateTime(documentedAt)}
                </span>
              ) : null}
              {uploaderName ? (
                <span className="inline-flex items-center gap-1">
                  <User size={12} aria-hidden="true" />
                  {uploaderName}
                  {uploaderRole ? ` (${formatRole(uploaderRole)})` : ""}
                </span>
              ) : null}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default function BeforeAfterComparison({
  complaintTitle,
  beforeMedia,
  afterMedia,
  complaintCreatedAt,
  reporterName,
  reporterRole,
  technicianName,
}: {
  complaintTitle: string;
  beforeMedia: ComparisonMediaItem[];
  afterMedia: ComparisonMediaItem[];
  complaintCreatedAt: string;
  reporterName?: string | null;
  reporterRole?: string | null;
  technicianName?: string | null;
}) {
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="m-0 text-xs text-slate-500">
          Dokumentasi kondisi fasilitas sebelum dan sesudah penanganan teknisi.
        </p>
        <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-600">
          <Clock size={12} aria-hidden="true" />
          Dilaporkan {formatDateTime(complaintCreatedAt)}
        </span>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <StageColumn
          badgeLabel="SEBELUM"
          badgeTone="before"
          heading="Kerusakan Awal"
          items={beforeMedia}
          fallbackDate={complaintCreatedAt}
          fallbackUploaderName={reporterName}
          fallbackUploaderRole={reporterRole}
          emptyTitle="Tidak ada bukti awal"
          emptyDescription="Pelapor tidak melampirkan foto atau video saat membuat pengaduan."
          complaintTitle={complaintTitle}
        />

        <StageColumn
          badgeLabel="SESUDAH"
          badgeTone="after"
          heading="Setelah Perbaikan"
          items={afterMedia}
          fallbackUploaderName={technicianName}
          fallbackUploaderRole={technicianName ? "TEKNISI" : null}
          emptyTitle="Dokumentasi perbaikan belum tersedia"
          emptyDescription={
            technicianName
              ? `Teknisi ${technicianName} belum mengunggah foto dokumentasi setelah perbaikan.`
              : "Bukti foto setelah perbaikan akan tampil di sini setelah teknisi menyelesaikan pekerjaan."
          }
          complaintTitle={complaintTitle}
        />
      </div>
    </div>
  );
}
