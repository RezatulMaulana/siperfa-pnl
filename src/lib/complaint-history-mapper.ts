import {
  isComplaintMediaArray,
  resolveBeforeMediaFallback,
  type ComplaintMediaItem,
} from "@/lib/complaint-media-types";
import type { ActivityItem, ComplaintItem } from "@/components/complaint-history-view";

type ApiComplaint = {
  id: string;
  title: string;
  category: string | null;
  description: string;
  photoUrl: string | null;
  videoUrl: string | null;
  location: string;
  priority: string;
  status: string;
  response: string | null;
  technicianReport: string | null;
  createdAt: string;
  updatedAt: string;
  activities: ActivityItem[];
  technician?: { name: string | null } | null;
  reporter?: { name?: string | null; role?: string | null } | null;
  beforeMedia?: ComplaintMediaItem[];
  afterMedia?: ComplaintMediaItem[];
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isNullableString(value: unknown): value is string | null {
  return value === null || typeof value === "string";
}

function isDateString(value: unknown): value is string {
  return (
    typeof value === "string" &&
    value.length > 0 &&
    !Number.isNaN(new Date(value).getTime())
  );
}

function isActivity(value: unknown): value is ActivityItem {
  return (
    isRecord(value) &&
    typeof value.id === "string" &&
    typeof value.title === "string" &&
    typeof value.description === "string" &&
    typeof value.type === "string" &&
    typeof value.actorName === "string" &&
    typeof value.actorRole === "string" &&
    isDateString(value.createdAt)
  );
}

export function isComplaintHistoryApiItem(
  value: unknown
): value is ApiComplaint {
  return (
    isRecord(value) &&
    typeof value.id === "string" &&
    typeof value.title === "string" &&
    (typeof value.category === "string" || value.category === null) &&
    typeof value.description === "string" &&
    isNullableString(value.photoUrl) &&
    isNullableString(value.videoUrl) &&
    typeof value.location === "string" &&
    typeof value.priority === "string" &&
    typeof value.status === "string" &&
    isNullableString(value.response) &&
    isNullableString(value.technicianReport) &&
    isDateString(value.createdAt) &&
    isDateString(value.updatedAt) &&
    Array.isArray(value.activities) &&
    value.activities.every(isActivity) &&
    (value.technician === undefined ||
      value.technician === null ||
      (isRecord(value.technician) &&
        (value.technician.name === null ||
          typeof value.technician.name === "string"))) &&
    (value.beforeMedia === undefined ||
      isComplaintMediaArray(value.beforeMedia)) &&
    (value.afterMedia === undefined || isComplaintMediaArray(value.afterMedia))
  );
}

export function toComplaintHistoryItem(value: ApiComplaint): ComplaintItem {
  const createdAt = new Date(value.createdAt).toISOString();
  const reporterName =
    isRecord(value.reporter) && typeof value.reporter.name === "string"
      ? value.reporter.name
      : null;
  const reporterRole =
    isRecord(value.reporter) && typeof value.reporter.role === "string"
      ? value.reporter.role
      : null;

  return {
    id: value.id.slice(0, 8).toUpperCase(),
    databaseId: value.id,
    title: value.title,
    category: value.category,
    description: value.description,
    photoUrl: value.photoUrl,
    videoUrl: value.videoUrl,
    location: value.location,
    priority: value.priority,
    status: value.status,
    response: value.response,
    technicianReport: value.technicianReport,
    technicianName:
      isRecord(value.technician) && typeof value.technician.name === "string"
        ? value.technician.name
        : null,
    reporterName,
    reporterRole,
    createdAt,
    updatedAt: new Date(value.updatedAt).toISOString(),
    activities: value.activities.map((activity) => ({
      ...activity,
      createdAt: new Date(activity.createdAt).toISOString(),
    })),
    beforeMedia: resolveBeforeMediaFallback({
      id: value.id,
      photoUrl: value.photoUrl,
      videoUrl: value.videoUrl,
      createdAt,
      reporter: { name: reporterName, role: reporterRole },
      beforeMedia: value.beforeMedia,
    }),
    afterMedia: value.afterMedia ?? [],
  };
}
