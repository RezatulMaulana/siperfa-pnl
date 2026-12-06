
import { NextResponse } from "next/server";
import { connect } from "node:tls";
import { readFileSync } from "node:fs";
import { join } from "node:path";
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

  const host = "gateway01.ap-northeast-1.prod.aws.tidbcloud.com";
  const certPath = join(process.cwd(), "certs", "isrgrootx1.pem");

  try {
    const ca = readFileSync(certPath);

    const result = await new Promise<{
      ok: boolean;
      message: string;
    }>((resolve) => {
      const socket = connect({
        host,
        port: 4000,
        servername: host,
        ca,
        rejectUnauthorized: true,
      });

      socket.setTimeout(10000);

      socket.once("secureConnect", () => {
        socket.destroy();
        resolve({
          ok: true,
          message: "TLS handshake successful",
        });
      });

      socket.once("timeout", () => {
        socket.destroy();
        resolve({
          ok: false,
          message: "TLS connection timeout",
        });
      });

      socket.once("error", (error) => {
        socket.destroy();
        resolve({
          ok: false,
          message:
            (error as NodeJS.ErrnoException).code ??
            error.message.slice(0, 300),
        });
      });
    });

    return NextResponse.json({
      ...result,
      certificateFound: true,
    }, {
      status: result.ok ? 200 : 502,
    });
  } catch (error) {
    const err = error as NodeJS.ErrnoException;

    return NextResponse.json({
      ok: false,
      certificateFound: false,
      message: err.code ?? err.message.slice(0, 300),
    }, { status: 500 });
  }
}
