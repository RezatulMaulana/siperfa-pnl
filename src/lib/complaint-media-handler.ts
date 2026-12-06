import { NextResponse } from "next/server";
import {
  canAccessComplaintMedia,
  getReadableComplaintMediaContentType,
  isValidReadableComplaintMediaPath,
  type ComplaintMediaKind,
  type ComplaintMediaOwner,
  type ComplaintMediaUser,
} from "@/lib/complaint-media";

export type ComplaintMediaDbRecord = {
  bucket: string;
  mediaType: "PHOTO" | "VIDEO";
  complaint: ComplaintMediaOwner;
};

export type MediaStreamResult = {
  status: number;
  body: ReadableStream<Uint8Array> | null;
  contentLength: string | null;
  contentRange: string | null;
  acceptRanges: string;
  etag?: string | null;
};

export type PhotoFallbackResult = {
  stream: ReadableStream<Uint8Array>;
  etag: string | null;
  contentLength: string | null;
};

export type MediaRouteHandlerDeps = {
  getSessionUser: () => Promise<ComplaintMediaUser | null>;
  findMediaByStoragePath: (
    storagePath: string
  ) => Promise<ComplaintMediaDbRecord | null>;
  findComplaintsByLegacyUrl: (
    kind: ComplaintMediaKind,
    urls: string[]
  ) => Promise<ComplaintMediaOwner[]>;
  validateBucket: (bucket: string) => void;
  downloadSupabasePhoto?: (
    pathname: string,
    bucket?: string | null
  ) => Promise<{ size: number; stream: () => ReadableStream<Uint8Array> } | null>;
  fetchVercelBlobPhoto?: (
    pathname: string
  ) => Promise<PhotoFallbackResult | null>;
  streamSupabaseVideo?: (
    pathname: string,
    rangeHeader: string | null,
    bucket?: string | null
  ) => Promise<MediaStreamResult | null>;
  fetchVercelBlobVideo?: (
    pathname: string,
    rangeHeader: string | null
  ) => Promise<MediaStreamResult | null>;
};

function privateTextResponse(body: string, status: number): NextResponse {
  return new NextResponse(body, {
    status,
    headers: {
      "Cache-Control": "private, no-store",
    },
  });
}

function buildVideoResponse(
  contentType: string,
  streamed: MediaStreamResult
): NextResponse {
  const headers: Record<string, string> = {
    "Content-Type": contentType,
    "Accept-Ranges": streamed.acceptRanges,
    "X-Content-Type-Options": "nosniff",
    "Cache-Control": "private, no-store",
  };

  if (streamed.status !== 416 && streamed.contentLength) {
    headers["Content-Length"] = streamed.contentLength;
  }
  if (streamed.contentRange) {
    headers["Content-Range"] = streamed.contentRange;
  }
  if (streamed.status !== 416 && streamed.etag) {
    headers.ETag = streamed.etag;
  }

  return new NextResponse(streamed.status === 416 ? null : streamed.body, {
    status: streamed.status,
    headers,
  });
}

async function authorizeMediaRequest(
  kind: ComplaintMediaKind,
  pathname: string | null,
  deps: MediaRouteHandlerDeps
): Promise<
  | {
      ok: true;
      pathname: string;
      contentType: string;
      bucket?: string;
    }
  | { ok: false; response: NextResponse }
> {
  const label = kind === "video" ? "Video" : "Foto";
  const endpoint =
    kind === "video" ? "/api/pengaduan/video" : "/api/pengaduan/foto";
  const expectedDbType = kind === "video" ? "VIDEO" : "PHOTO";

  const user = await deps.getSessionUser();
  if (!user) {
    return { ok: false, response: privateTextResponse("Silakan login", 401) };
  }

  if (!pathname || !isValidReadableComplaintMediaPath(pathname, kind)) {
    return {
      ok: false,
      response: privateTextResponse(`${label} tidak valid`, 400),
    };
  }

  const encodedUrl = `${endpoint}?pathname=${encodeURIComponent(pathname)}`;
  const rawUrl = `${endpoint}?pathname=${pathname}`;

  const mediaRecord = await deps.findMediaByStoragePath(pathname);

  if (mediaRecord && mediaRecord.mediaType !== expectedDbType) {
    return {
      ok: false,
      response: privateTextResponse(`${label} tidak valid`, 400),
    };
  }

  if (mediaRecord) {
    if (!canAccessComplaintMedia(user, mediaRecord.complaint)) {
      return {
        ok: false,
        response: privateTextResponse("Akses ditolak", 403),
      };
    }

    deps.validateBucket(mediaRecord.bucket);
  } else {
    const complaints = await deps.findComplaintsByLegacyUrl(kind, [
      encodedUrl,
      rawUrl,
    ]);

    if (complaints.length === 0) {
      return {
        ok: false,
        response: privateTextResponse(`${label} tidak ditemukan`, 404),
      };
    }

    if (!complaints.some((complaint) => canAccessComplaintMedia(user, complaint))) {
      return {
        ok: false,
        response: privateTextResponse("Akses ditolak", 403),
      };
    }
  }

  const contentType =
    getReadableComplaintMediaContentType(pathname) ||
    "application/octet-stream";

  return {
    ok: true,
    pathname,
    contentType,
    bucket: mediaRecord?.bucket,
  };
}

export async function handleComplaintPhotoGet(
  pathname: string | null,
  deps: MediaRouteHandlerDeps
): Promise<NextResponse> {
  try {
    const auth = await authorizeMediaRequest("image", pathname, deps);
    if (!auth.ok) return auth.response;

    const media = deps.downloadSupabasePhoto
      ? await deps.downloadSupabasePhoto(auth.pathname, auth.bucket)
      : null;

    if (media) {
      return new NextResponse(media.stream(), {
        headers: {
          "Content-Type": auth.contentType,
          "Content-Length": String(media.size),
          "X-Content-Type-Options": "nosniff",
          "Cache-Control": "private, no-store",
        },
      });
    }

    const blob = deps.fetchVercelBlobPhoto
      ? await deps.fetchVercelBlobPhoto(auth.pathname)
      : null;

    if (blob) {
      const headers: Record<string, string> = {
        "Content-Type": auth.contentType,
        "X-Content-Type-Options": "nosniff",
        "Cache-Control": "private, no-store",
      };

      if (blob.contentLength) {
        headers["Content-Length"] = blob.contentLength;
      }
      if (blob.etag) {
        headers.ETag = blob.etag;
      }

      return new NextResponse(blob.stream, { headers });
    }

    return privateTextResponse("Foto tidak ditemukan", 404);
  } catch {
    console.error("BACA FOTO PENGADUAN: gagal membaca media.");
    return privateTextResponse("Gagal membaca foto", 500);
  }
}

export async function handleComplaintVideoGet(
  pathname: string | null,
  rangeHeader: string | null,
  deps: MediaRouteHandlerDeps
): Promise<NextResponse> {
  try {
    const auth = await authorizeMediaRequest("video", pathname, deps);
    if (!auth.ok) return auth.response;

    const streamed = deps.streamSupabaseVideo
      ? await deps.streamSupabaseVideo(auth.pathname, rangeHeader, auth.bucket)
      : null;

    if (streamed) {
      return buildVideoResponse(auth.contentType, streamed);
    }

    const blobStream = deps.fetchVercelBlobVideo
      ? await deps.fetchVercelBlobVideo(auth.pathname, rangeHeader)
      : null;

    if (blobStream) {
      return buildVideoResponse(auth.contentType, blobStream);
    }

    return privateTextResponse("Video tidak ditemukan", 404);
  } catch {
    console.error("BACA VIDEO PENGADUAN: gagal membaca media.");
    return privateTextResponse("Gagal membaca video", 500);
  }
}
