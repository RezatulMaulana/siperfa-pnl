import { NextResponse } from "next/server";
import { createConnection } from "node:net";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const result = await new Promise<{
    ok: boolean;
    message: string;
  }>((resolve) => {
    const socket = createConnection({
      host: "gateway01.ap-northeast-1.prod.aws.tidbcloud.com",
      port: 4000,
    });

    socket.setTimeout(7000);

    socket.once("connect", () => {
      socket.destroy();
      resolve({
        ok: true,
        message: "TCP connection successful",
      });
    });

    socket.once("timeout", () => {
      socket.destroy();
      resolve({
        ok: false,
        message: "TCP connection timeout",
      });
    });

    socket.once("error", (error) => {
      socket.destroy();
      resolve({
        ok: false,
        message: (error as NodeJS.ErrnoException).code ?? "Connection failed",
      });
    });
  });

  return NextResponse.json(result, {
    status: result.ok ? 200 : 502,
  });
}

