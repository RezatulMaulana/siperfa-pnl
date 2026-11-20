
import { NextResponse } from "next/server";
import net from "node:net";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  return new Promise((resolve) => {
    const socket = net.createConnection({
      host: "gateway01.ap-northeast-1.prod.aws.tidbcloud.com",
      port: 4000,
    });

    const timer = setTimeout(() => {
      socket.destroy();
      resolve(
        NextResponse.json({
          ok: false,
          stage: "TCP",
          message: "Connection timeout",
        }, { status: 504 })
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
        })
      );
    });

    socket.once("error", (error) => {
      clearTimeout(timer);

      resolve(
        NextResponse.json({
          ok: false,
          stage: "TCP",
          code: error.code ?? null,
          message: error.message,
        }, { status: 500 })
      );
    });
  });
}
