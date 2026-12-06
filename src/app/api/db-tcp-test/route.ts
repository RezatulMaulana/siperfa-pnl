
import fs from "node:fs";
import path from "node:path";
import { NextResponse } from "next/server";
import net from "node:net";
import { getSessionUser } from "@/lib/session";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(): Promise<Response> {
  const user = await getSessionUser();

  if (!user || user.role !== "ADMIN") {
    return NextResponse.json(
      { ok: false, message: "Akses hanya untuk Admin" },
      { status: user ? 403 : 401 }
    );
  }

  return new Promise<Response>((resolve) => {
    const socket = net.createConnection({
      host: "gateway01.ap-northeast-1.prod.aws.tidbcloud.com",
      port: 4000,
    });

    const timer = setTimeout(() => {
      socket.destroy();

      resolve(
        NextResponse.json(
          {
            ok: false,
            stage: "TCP",
            message: "Connection timeout",
          },
          { status: 504 }
        )
      );
    }, 10000);

    socket.once("connect", () => {
      clearTimeout(timer);
      socket.destroy();

      resolve(
        NextResponse.json({
          ok: true,
          stage: "TCP",
          message: "TCP connection successful",
          certificateExists: fs.existsSync(
            path.join(process.cwd(), "certs", "isrgrootx1.pem")
          ),
          workingDirectory: process.cwd(),
        })
      );
    });

    socket.once("error", (error) => {
      clearTimeout(timer);

      const networkError = error as NodeJS.ErrnoException;

      resolve(
        NextResponse.json(
          {
            ok: false,
            stage: "TCP",
            code: networkError.code ?? null,
            message: networkError.message,
          },
          { status: 500 }
        )
      );
    });
  });
}
