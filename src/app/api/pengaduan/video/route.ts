import { NextRequest } from "next/server";
import { handleComplaintVideoGet } from "@/lib/complaint-media-handler";
import { createComplaintMediaRouteDeps } from "@/lib/complaint-media-route-deps";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const pathname = req.nextUrl.searchParams.get("pathname");
  const rangeHeader = req.headers.get("range");
  return handleComplaintVideoGet(
    pathname,
    rangeHeader,
    createComplaintMediaRouteDeps()
  );
}
