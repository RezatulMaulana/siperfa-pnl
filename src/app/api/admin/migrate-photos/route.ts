import { put } from "@vercel/blob";
import { randomUUID } from "crypto";
import { prisma } from "@/lib/prisma";
import { getSessionUser } from "@/lib/session";
import { NextRequest, NextResponse } from "next/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ message: "Login diperlukan" }, { status: 401 });
  if (user.role !== "ADMIN") return NextResponse.json({ message: "Akses ditolak" }, { status: 403 });

  try {
    const form = await req.formData();
    const files = form.getAll("photos").filter((x): x is File => x instanceof File && x.size > 0);
    if (!files.length) return NextResponse.json({ message: "Pilih foto dahulu" }, { status: 400 });

    const results = [];

    for (const file of files) {
      try {
        if (!/^[0-9a-f-]{36}\.(jpg|jpeg|png|webp)$/i.test(file.name)) {
          results.push({ file: file.name, status: "Nama file tidak valid" });
          continue;
        }

        const oldUrl = `/uploads/${file.name}`;
        const complaint = await prisma.complaint.findFirst({
          where: { photoUrl: oldUrl },
          select: { id: true },
        });

        if (!complaint) {
          results.push({ file: file.name, status: "Tidak ditemukan di database" });
          continue;
        }

        const bytes = Buffer.from(await file.arrayBuffer());
        const blob = await put(
          `pengaduan/${randomUUID()}-${file.name}`,
          bytes,
          { access: "private", contentType: file.type }
        );

        const newUrl = `/api/pengaduan/foto?pathname=${encodeURIComponent(blob.pathname)}`;

        await prisma.complaint.update({
          where: { id: complaint.id },
          data: { photoUrl: newUrl },
        });

        results.push({ file: file.name, status: "Berhasil dipindahkan" });
      } catch (error) {
        console.error("MIGRASI FOTO:", file.name, error);
        results.push({ file: file.name, status: "Gagal dipindahkan" });
      }
    }

    return NextResponse.json({ results });
  } catch (error) {
    console.error("MIGRASI FOTO ERROR:", error);
    return NextResponse.json({ message: "Proses migrasi gagal" }, { status: 500 });
  }
}
