import { createHash } from "node:crypto";
import { get, head, type GetBlobResult, type HeadBlobResult } from "@vercel/blob";
import {
  assertReadableComplaintMediaPath,
  MAX_VIDEO_BYTES,
  parseHttpRangeHeader,
  parseHttpRangeSyntax,
  type ComplaintMediaKind,
} from "@/lib/complaint-media";

export type VercelBlobAdapter = {
  get: typeof get;
  head: typeof head;
};

const defaultVercelBlobAdapter: VercelBlobAdapter = {
  get,
  head,
};

export type VercelBlobStreamResponse = {
  status: 200 | 206 | 416;
  body: ReadableStream<Uint8Array> | null;
  contentLength: string | null;
  contentRange: string | null;
  acceptRanges: string;
  etag: string | null;
};

function isVercelBlobNotFoundError(error: unknown): boolean {
  if (!error || typeof error !== "object") return false;
  const name = "name" in error ? String((error as { name?: unknown }).name) : "";
  const message =
    "message" in error ? String((error as { message?: unknown }).message) : "";
  return (
    name === "BlobNotFoundError" ||
    /not found|404/i.test(message)
  );
}

function isVercelBlobRangeError(error: unknown): boolean {
  if (!error || typeof error !== "object") return false;
  const message =
    "message" in error ? String((error as { message?: unknown }).message) : "";
  return /\b416\b|range not satisfiable/i.test(message);
}

export function isVercelBlobConfigured(): boolean {
  return Boolean(
    process.env.BLOB_READ_WRITE_TOKEN?.trim() ||
      (process.env.VERCEL_OIDC_TOKEN?.trim() &&
        process.env.BLOB_STORE_ID?.trim())
  );
}

export async function getVercelBlobInfo(
  pathname: string,
  kind?: ComplaintMediaKind,
  adapter: Pick<VercelBlobAdapter, "head"> = defaultVercelBlobAdapter
): Promise<{
  exists: boolean;
  size: number | null;
  contentType: string | null;
  etag: string | null;
} | null> {
  assertReadableComplaintMediaPath(pathname, kind);

  try {
    const meta: HeadBlobResult = await adapter.head(pathname);
    return {
      exists: true,
      size: typeof meta.size === "number" ? meta.size : null,
      contentType: meta.contentType || null,
      etag: meta.etag || null,
    };
  } catch (error) {
    if (isVercelBlobNotFoundError(error)) {
      return {
        exists: false,
        size: null,
        contentType: null,
        etag: null,
      };
    }

    return null;
  }
}

export async function fetchVercelBlobPhotoStream(
  pathname: string,
  adapter: Pick<VercelBlobAdapter, "get"> = defaultVercelBlobAdapter
): Promise<{
  stream: ReadableStream<Uint8Array>;
  etag: string | null;
  contentLength: string | null;
} | null> {
  assertReadableComplaintMediaPath(pathname, "image");

  try {
    const blob: GetBlobResult | null = await adapter.get(pathname, {
      access: "private",
    });

    if (!blob || blob.statusCode !== 200 || !blob.stream) {
      return null;
    }

    return {
      stream: blob.stream,
      etag: blob.blob.etag || null,
      contentLength:
        blob.headers.get("content-length") ??
        (blob.blob.size > 0 ? String(blob.blob.size) : null),
    };
  } catch {
    return null;
  }
}

export async function fetchVercelBlobVideoStream(
  pathname: string,
  rangeHeader?: string | null,
  adapter: VercelBlobAdapter = defaultVercelBlobAdapter
): Promise<VercelBlobStreamResponse | null> {
  assertReadableComplaintMediaPath(pathname, "video");

  if (rangeHeader) {
    const syntax = parseHttpRangeSyntax(rangeHeader);
    if (!syntax.valid) {
      const info = await getVercelBlobInfo(pathname, "video", adapter);
      if (!info || !info.exists) {
        return null;
      }

      return {
        status: 416,
        body: null,
        contentLength: null,
        contentRange: `bytes */${info.size ?? "*"}`,
        acceptRanges: "bytes",
        etag: info.etag,
      };
    }
  }

  try {
    const blob = await adapter.get(pathname, {
      access: "private",
      ...(rangeHeader ? { headers: { Range: rangeHeader } } : {}),
    });

    if (!blob || blob.statusCode !== 200 || !blob.stream) {
      return null;
    }

    const upstreamContentRange = blob.headers.get("content-range");
    const upstreamContentLength = blob.headers.get("content-length");
    const upstreamAcceptRanges = blob.headers.get("accept-ranges") || "bytes";

    if (rangeHeader && upstreamContentRange) {
      return {
        status: 206,
        body: blob.stream,
        contentLength: upstreamContentLength,
        contentRange: upstreamContentRange,
        acceptRanges: upstreamAcceptRanges,
        etag: blob.blob.etag || null,
      };
    }

    if (rangeHeader) {
      // If upstream returned full 200 despite Range header, validate & slice cleanly.
      const fullBytes = await readStreamBounded(blob.stream, MAX_VIDEO_BYTES);
      const parsed = parseHttpRangeHeader(rangeHeader, fullBytes.length);
      if (!parsed.ok) {
        return {
          status: 416,
          body: null,
          contentLength: null,
          contentRange: parsed.contentRange,
          acceptRanges: "bytes",
          etag: blob.blob.etag || null,
        };
      }

      const slice = fullBytes.subarray(parsed.start, parsed.end + 1);
      return {
        status: 206,
        body: new ReadableStream<Uint8Array>({
          start(controller) {
            controller.enqueue(slice);
            controller.close();
          },
        }),
        contentLength: String(parsed.length),
        contentRange: parsed.contentRange,
        acceptRanges: "bytes",
        etag: blob.blob.etag || null,
      };
    }

    return {
      status: 200,
      body: blob.stream,
      contentLength:
        upstreamContentLength ??
        (blob.blob.size > 0 ? String(blob.blob.size) : null),
      contentRange: null,
      acceptRanges: upstreamAcceptRanges,
      etag: blob.blob.etag || null,
    };
  } catch (error) {
    if (rangeHeader && isVercelBlobRangeError(error)) {
      const info = await getVercelBlobInfo(pathname, "video", adapter);
      if (!info || !info.exists) {
        return null;
      }

      return {
        status: 416,
        body: null,
        contentLength: null,
        contentRange: `bytes */${info.size ?? "*"}`,
        acceptRanges: "bytes",
        etag: info.etag,
      };
    }

    return null;
  }
}

export async function readStreamBounded(
  stream: ReadableStream<Uint8Array>,
  maxBytes: number
): Promise<Buffer> {
  const reader = stream.getReader();
  const chunks: Buffer[] = [];
  let total = 0;

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    if (!value || value.byteLength === 0) continue;
    total += value.byteLength;
    if (total > maxBytes) {
      await reader.cancel().catch(() => {});
      throw new Error(`Ukuran media melebihi batas maksimal ${maxBytes} byte.`);
    }
    chunks.push(Buffer.from(value));
  }

  return Buffer.concat(chunks, total);
}

export async function downloadVercelBlobBounded(
  pathname: string,
  kind: ComplaintMediaKind,
  maxBytes: number,
  adapter: VercelBlobAdapter = defaultVercelBlobAdapter
): Promise<{
  bytes: Buffer;
  contentType: string | null;
  checksum: string;
} | null> {
  assertReadableComplaintMediaPath(pathname, kind);

  const meta = await getVercelBlobInfo(pathname, kind, adapter);
  if (meta && !meta.exists) {
    return null;
  }

  if (meta?.size !== null && meta?.size !== undefined && meta.size > maxBytes) {
    throw new Error(
      kind === "image"
        ? "Ukuran foto sumber di Vercel Blob melebihi batas maksimal 4 MB."
        : "Ukuran video sumber di Vercel Blob melebihi batas maksimal 20 MB."
    );
  }

  const blob = await adapter.get(pathname, {
    access: "private",
    useCache: false,
  });

  if (!blob || blob.statusCode !== 200 || !blob.stream) {
    return null;
  }

  const bytes = await readStreamBounded(blob.stream, maxBytes);
  const checksum = createHash("sha256").update(bytes).digest("hex");

  return {
    bytes,
    contentType: blob.blob.contentType || meta?.contentType || null,
    checksum,
  };
}
