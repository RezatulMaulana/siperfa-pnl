import type { ComplaintMediaItem } from "@/lib/complaint-media-types";
import { getTechnicianAssignedTasks } from "@/lib/dashboard-queries";

export type TechnicianActivity = {
  id: string;
  type: string;
  title: string;
  description: string;
  actorName: string;
  actorRole: string;
  createdAt: string;
};

export type TechnicianTask = {
  id: string;
  title: string;
  category: string | null;
  description: string;
  photoUrl: string | null;
  videoUrl: string | null;
  location: string;
  priority: string;
  status: string;
  technicianReport: string | null;
  response: string | null;
  createdAt: string;
  updatedAt: string;
  reporter: { name: string; role?: string };
  facility: {
    name: string;
    category: string;
    location: string;
  } | null;
  activities: TechnicianActivity[];
  beforeMedia: ComplaintMediaItem[];
  afterMedia: ComplaintMediaItem[];
};

export async function fetchAssignedTechnicianTasks(
  userId: string
): Promise<TechnicianTask[]> {
  return getTechnicianAssignedTasks(userId);
}
