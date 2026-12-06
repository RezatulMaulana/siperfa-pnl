"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";

type PaginationControlsProps = {
  currentPage: number;
  totalItems: number;
  pageSize: number;
  onPageChange: (page: number) => void;
  itemLabel?: string;
  variant?: "default" | "admin";
};

export default function PaginationControls({
  currentPage,
  totalItems,
  pageSize,
  onPageChange,
  itemLabel = "data",
  variant = "default",
}: PaginationControlsProps) {
  const totalPages = Math.ceil(totalItems / pageSize);

  if (totalPages <= 1) {
    return null;
  }

  const safePage = Math.min(Math.max(1, currentPage), totalPages);
  const startIndex = (safePage - 1) * pageSize + 1;
  const endIndex = Math.min(safePage * pageSize, totalItems);

  const navClass =
    variant === "admin"
      ? "mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-[#e7e3da] pt-3 text-xs text-[#737373]"
      : "mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 pt-3 text-xs text-slate-600";

  const buttonClass =
    variant === "admin"
      ? "inline-flex min-h-8 items-center gap-1 rounded-[6px] border border-[#d5cfc2] bg-white px-3 py-1.5 text-xs font-semibold text-[#12304a] hover:bg-[#faf8f3] disabled:cursor-not-allowed disabled:opacity-50"
      : "inline-flex min-h-9 items-center gap-1 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50";

  return (
    <nav
      aria-label="Navigasi halaman"
      className={navClass}
    >
      <p className="m-0">
        Menampilkan <strong className={variant === "admin" ? "text-[#12304a]" : ""}>{startIndex}</strong>–<strong className={variant === "admin" ? "text-[#12304a]" : ""}>{endIndex}</strong>{" "}
        dari <strong className={variant === "admin" ? "text-[#12304a]" : ""}>{totalItems}</strong> {itemLabel} (Halaman{" "}
        <strong className={variant === "admin" ? "text-[#12304a]" : ""}>{safePage}</strong> dari <strong className={variant === "admin" ? "text-[#12304a]" : ""}>{totalPages}</strong>)
      </p>

      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={() => onPageChange(safePage - 1)}
          disabled={safePage <= 1}
          className={buttonClass}
        >
          <ChevronLeft size={14} aria-hidden="true" />
          Sebelumnya
        </button>

        <button
          type="button"
          onClick={() => onPageChange(safePage + 1)}
          disabled={safePage >= totalPages}
          className={buttonClass}
        >
          Berikutnya
          <ChevronRight size={14} aria-hidden="true" />
        </button>
      </div>
    </nav>
  );
}
