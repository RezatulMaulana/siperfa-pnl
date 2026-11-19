
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const result = await prisma.$queryRaw<
      Array<{ result: number }>
    >`SELECT 1 AS result`;

    return NextResponse.json({
      ok: true,
      message: "Prisma query successful",
      result,
    });
  } catch (error) {
    const err = error as Error & { code?: string };

    return NextResponse.json(
      {
        ok: false,
        errorName: err.name,
        code: err.code ?? null,
        message: err.message.slice(0, 500),
      },
      { status: 502 }
    );
  }
}
