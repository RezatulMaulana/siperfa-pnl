"use client";

import ComplaintCreateForm from "@/components/complaint-create-form";

export default function ComplaintForm() {
  return (
    <ComplaintCreateForm
      role="MAHASISWA"
      homeHref="/mahasiswa"
      historyHref="/mahasiswa/pengaduan-saya"
      homeLabel="Ringkasan"
    />
  );
}
