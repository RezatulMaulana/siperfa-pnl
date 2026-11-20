
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  try {
    await prisma.$connect();

    const result = await prisma.$queryRaw<
      Array<{ test: number }>
    >`SELECT 1 AS test`;

    return NextResponse.json({
      ok: true,
      message: "Prisma berhasil terhubung ke database",
      result,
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
        name: err.name ?? "UnknownError",
        code: err.code ?? null,
        message: err.message?.slice(0, 500) ?? "Connection failed",
      },
      { status: 500 }
    );
  }
}
