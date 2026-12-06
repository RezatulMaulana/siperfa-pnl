
import fs from "node:fs";
import path from "node:path";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSessionUser } from "@/lib/session";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const user = await getSessionUser();

  if (!user || user.role !== "ADMIN") {
    return NextResponse.json(
      { ok: false, message: "Akses hanya untuk Admin" },
      { status: user ? 403 : 401 }
    );
  }

  const rawUrl = process.env.DATABASE_URL;

  if (!rawUrl) {
    return NextResponse.json(
      {
        ok: false,
        stage: "ENV",
        message: "DATABASE_URL tidak ditemukan",
      },
      { status: 500 }
    );
  }

  let databaseInfo;

  try {
    const url = new URL(rawUrl);
    const sslcert = url.searchParams.get("sslcert");

    const certPath = sslcert
      ? path.resolve(process.cwd(), "prisma", sslcert)
      : null;

    let certificateReadable = false;

    if (certPath) {
      try {
        fs.accessSync(certPath, fs.constants.R_OK);
        certificateReadable = true;
      } catch {
        certificateReadable = false;
      }
    }

    databaseInfo = {
      host: url.hostname,
      port: url.port,
      database: url.pathname.replace("/", ""),
      sslaccept: url.searchParams.get("sslaccept"),
      sslcertConfigured: Boolean(sslcert),
      certPath,
      certificateExists: certPath
        ? fs.existsSync(certPath)
        : false,
      certificateReadable,
    };
  } catch {
    return NextResponse.json(
      {
        ok: false,
        stage: "ENV",
        message: "Format DATABASE_URL tidak valid",
      },
      { status: 500 }
    );
  }

  try {
    await prisma.$connect();

    const result = await prisma.$queryRaw<
      Array<{ test: bigint | number }>
    >`SELECT 1 AS test`;
const complaintCount = await prisma.complaint.count();
    return NextResponse.json({
      ok: true,
      stage: "PRISMA",
      message: "Prisma berhasil terhubung ke TiDB Cloud",
      databaseInfo,
      result: result.map((row) => ({
        test: Number(row.test),
      })),
      complaintCount,
    });
  } catch (error) {
    const err = error as {
      name?: string;
      code?: string;
      message?: string;
    };

    console.error("PRISMA CONNECTION TEST:", err);

    return NextResponse.json(
      {
        ok: false,
        stage: "PRISMA",
        databaseInfo,
        error: {
          name: err.name ?? "UnknownError",
          code: err.code ?? null,
          message:
            err.message?.slice(0, 500) ?? "Connection failed",
        },
      },
      { status: 500 }
    );
  }
}
