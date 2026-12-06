import "server-only";

import { prisma } from "@/lib/prisma";
import { getSessionUser } from "@/lib/session";
import {
  downloadComplaintMedia,
  resolveComplaintMediaBucket,
  streamComplaintMedia,
} from "@/lib/supabase/storage";
import {
  fetchVercelBlobPhotoStream,
  fetchVercelBlobVideoStream,
} from "@/lib/vercel-blob-media";
import type { MediaRouteHandlerDeps } from "@/lib/complaint-media-handler";

export function createComplaintMediaRouteDeps(): MediaRouteHandlerDeps {
  return {
    getSessionUser,
    findMediaByStoragePath: async (storagePath) =>
      prisma.complaintMedia.findUnique({
        where: { storagePath },
        select: {
          bucket: true,
          mediaType: true,
          complaint: {
            select: { reporterId: true, technicianId: true },
          },
        },
      }),
    findComplaintsByLegacyUrl: async (kind, urls) =>
      prisma.complaint.findMany({
        where:
          kind === "video"
            ? { OR: urls.map((videoUrl) => ({ videoUrl })) }
            : { OR: urls.map((photoUrl) => ({ photoUrl })) },
        select: { reporterId: true, technicianId: true },
      }),
    validateBucket: (bucket) => {
      resolveComplaintMediaBucket(bucket);
    },
    downloadSupabasePhoto: (pathname, bucket) =>
      downloadComplaintMedia(pathname, "image", {
        allowLegacyPath: true,
        bucket,
      }),
    fetchVercelBlobPhoto: fetchVercelBlobPhotoStream,
    streamSupabaseVideo: (pathname, rangeHeader, bucket) =>
      streamComplaintMedia(pathname, "video", rangeHeader, {
        allowLegacyPath: true,
        bucket,
      }),
    fetchVercelBlobVideo: fetchVercelBlobVideoStream,
  };
}
