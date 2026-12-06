import "server-only";

import type { Prisma } from "@prisma/client";
import { partitionComplaintMedia } from "@/lib/complaint-media";
import { resolveBeforeMediaFallback } from "@/lib/complaint-media-types";
import { toComplaintHistoryItem } from "@/lib/complaint-history-mapper";
import { prisma } from "@/lib/prisma";
import { buildComplaintListWhere } from "@/lib/technician-policy";

type StatusGroupRow = {
  status: string;
  _count: {
    _all: number;
  };
};

export type StatusSummary = {
  total: number;
  menunggu: number;
  diproses: number;
  selesai: number;
  ditolak: number;
};

export function summarizeStatusCounts(rows: StatusGroupRow[]): StatusSummary {
  const counts = {
    MENUNGGU: 0,
    DIPROSES: 0,
    SELESAI: 0,
    DITOLAK: 0,
  };

  let total = 0;

  for (const row of rows) {
    const count = row._count._all;
    total += count;
    if (row.status in counts) {
      counts[row.status as keyof typeof counts] = count;
    }
  }

  return {
    total,
    menunggu: counts.MENUNGGU,
    diproses: counts.DIPROSES,
    selesai: counts.SELESAI,
    ditolak: counts.DITOLAK,
  };
}

const complaintMediaSelect = {
  id: true,
  mediaType: true,
  stage: true,
  storagePath: true,
  mimeType: true,
  originalName: true,
  sizeBytes: true,
  caption: true,
  createdAt: true,
  uploadedById: true,
  uploadedBy: {
    select: {
      id: true,
      name: true,
      role: true,
    },
  },
} satisfies Prisma.ComplaintMediaSelect;

const complaintActivitySelect = {
  id: true,
  title: true,
  description: true,
  type: true,
  actorName: true,
  actorRole: true,
  createdAt: true,
} satisfies Prisma.ComplaintActivitySelect;

export async function getAdminDashboardOverview() {
  const [
    statusGroups,
    fasilitas,
    totalPengguna,
    recentComplaints,
    recentActivities,
  ] = await Promise.all([
    prisma.complaint.groupBy({
      by: ["status"],
      _count: { _all: true },
    }),
    prisma.facility.count(),
    prisma.user.count(),
    prisma.complaint.findMany({
      orderBy: { createdAt: "desc" },
      take: 5,
      select: {
        id: true,
        title: true,
        category: true,
        priority: true,
        location: true,
        status: true,
        createdAt: true,
        reporter: {
          select: { name: true },
        },
      },
    }),
    prisma.complaintActivity.findMany({
      orderBy: { createdAt: "desc" },
      take: 8,
      select: {
        id: true,
        title: true,
        description: true,
        actorName: true,
        actorRole: true,
        createdAt: true,
      },
    }),
  ]);

  const summary = summarizeStatusCounts(statusGroups);

  return {
    statistics: {
      totalPengaduan: summary.total,
      menunggu: summary.menunggu,
      diproses: summary.diproses,
      selesai: summary.selesai,
      ditolak: summary.ditolak,
      fasilitas,
      totalPengguna,
    },
    pengaduanTerbaru: recentComplaints.map((item) => ({
      id: item.id,
      title: item.title,
      category: item.category,
      priority: item.priority,
      location: item.location,
      reporter: item.reporter,
      status: item.status,
      createdAt: item.createdAt.toISOString(),
    })),
    aktivitasTerbaru: recentActivities.map((activity) => ({
      id: activity.id,
      title: activity.title,
      description: activity.description,
      actorName: activity.actorName,
      actorRole: activity.actorRole,
      createdAt: activity.createdAt.toISOString(),
    })),
  };
}

export async function getAdminComplaintsAndTechnicians() {
  const [complaints, technicians] = await Promise.all([
    prisma.complaint.findMany({
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        title: true,
        category: true,
        description: true,
        location: true,
        priority: true,
        photoUrl: true,
        videoUrl: true,
        status: true,
        response: true,
        technicianReport: true,
        createdAt: true,
        updatedAt: true,
        reporter: {
          select: {
            id: true,
            name: true,
            email: true,
            role: true,
          },
        },
        technician: {
          select: {
            id: true,
            name: true,
          },
        },
        media: {
          orderBy: { createdAt: "asc" },
          select: complaintMediaSelect,
        },
      },
    }),
    prisma.user.findMany({
      where: { role: "TEKNISI" },
      select: {
        id: true,
        name: true,
        email: true,
      },
      orderBy: { name: "asc" },
    }),
  ]);

  return {
    complaints: complaints.map((item) => {
      const { beforeMedia, afterMedia } = partitionComplaintMedia(item);
      return {
        id: item.id,
        title: item.title,
        category: item.category,
        description: item.description,
        location: item.location,
        priority: item.priority,
        photoUrl: item.photoUrl,
        videoUrl: item.videoUrl,
        status: item.status,
        response: item.response,
        technicianReport: item.technicianReport,
        createdAt: item.createdAt.toISOString(),
        updatedAt: item.updatedAt.toISOString(),
        reporter: {
          name: item.reporter.name,
          email: item.reporter.email,
          role: item.reporter.role,
        },
        technician: item.technician,
        beforeMedia,
        afterMedia,
      };
    }),
    technicians,
  };
}

export async function getAdminHistoryComplaints() {
  const complaints = await prisma.complaint.findMany({
    orderBy: { updatedAt: "desc" },
    select: {
      id: true,
      title: true,
      category: true,
      description: true,
      photoUrl: true,
      videoUrl: true,
      location: true,
      priority: true,
      status: true,
      response: true,
      technicianReport: true,
      createdAt: true,
      updatedAt: true,
      reporter: {
        select: {
          id: true,
          name: true,
          email: true,
          role: true,
        },
      },
      technician: {
        select: {
          id: true,
          name: true,
          email: true,
        },
      },
      facility: {
        select: {
          name: true,
          location: true,
        },
      },
      media: {
        orderBy: { createdAt: "asc" },
        select: complaintMediaSelect,
      },
    },
  });

  return complaints.map((item) => {
    const { beforeMedia, afterMedia } = partitionComplaintMedia(item);
    return {
      id: item.id,
      title: item.title,
      category: item.category,
      description: item.description,
      photoUrl: item.photoUrl,
      videoUrl: item.videoUrl,
      location: item.location,
      priority: item.priority,
      status: item.status,
      response: item.response,
      technicianReport: item.technicianReport,
      createdAt: item.createdAt.toISOString(),
      updatedAt: item.updatedAt.toISOString(),
      reporter: {
        name: item.reporter.name,
        email: item.reporter.email,
        role: item.reporter.role,
      },
      technician: item.technician,
      facility: item.facility,
      beforeMedia,
      afterMedia,
    };
  });
}

export async function getAdminReportComplaints() {
  const complaints = await prisma.complaint.findMany({
    orderBy: { createdAt: "desc" },
    select: {
      id: true,
      title: true,
      category: true,
      location: true,
      priority: true,
      status: true,
      description: true,
      createdAt: true,
      reporter: {
        select: {
          name: true,
          email: true,
        },
      },
      technician: {
        select: {
          name: true,
          email: true,
        },
      },
      facility: {
        select: {
          name: true,
        },
      },
    },
  });

  return complaints.map((item) => ({
    ...item,
    createdAt: item.createdAt.toISOString(),
  }));
}

export async function getAdminFacilities() {
  const facilities = await prisma.facility.findMany({
    select: {
      id: true,
      name: true,
      category: true,
      location: true,
      condition: true,
      description: true,
      createdAt: true,
      _count: {
        select: {
          complaints: true,
        },
      },
    },
    orderBy: { createdAt: "desc" },
  });

  return facilities.map((facility) => ({
    ...facility,
    createdAt: facility.createdAt.toISOString(),
  }));
}

export async function getAdminUsers() {
  const users = await prisma.user.findMany({
    select: {
      id: true,
      name: true,
      email: true,
      role: true,
      createdAt: true,
      _count: {
        select: {
          complaints: true,
          assignments: true,
          notifications: true,
        },
      },
    },
    orderBy: { createdAt: "desc" },
  });

  return users.map((user) => ({
    ...user,
    createdAt: user.createdAt.toISOString(),
  }));
}

export async function getAdminTechnicianMonitoring() {
  const [technicians, complaints] = await Promise.all([
    prisma.user.findMany({
      where: { role: "TEKNISI" },
      select: {
        id: true,
        name: true,
        email: true,
        createdAt: true,
      },
      orderBy: { name: "asc" },
    }),
    prisma.complaint.findMany({
      where: {
        technicianId: { not: null },
      },
      select: {
        id: true,
        title: true,
        category: true,
        description: true,
        photoUrl: true,
        videoUrl: true,
        location: true,
        priority: true,
        status: true,
        technicianReport: true,
        response: true,
        createdAt: true,
        updatedAt: true,
        technicianId: true,
        reporter: {
          select: {
            id: true,
            name: true,
            email: true,
            role: true,
          },
        },
        technician: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },
        facility: {
          select: {
            name: true,
            location: true,
          },
        },
        media: {
          orderBy: { createdAt: "asc" },
          select: complaintMediaSelect,
        },
      },
      orderBy: { updatedAt: "desc" },
    }),
  ]);

  const countsByTech = new Map<
    string,
    {
      total: number;
      menunggu: number;
      diproses: number;
      selesai: number;
      ditolak: number;
    }
  >();

  for (const item of complaints) {
    if (!item.technicianId) continue;

    let bucket = countsByTech.get(item.technicianId);
    if (!bucket) {
      bucket = {
        total: 0,
        menunggu: 0,
        diproses: 0,
        selesai: 0,
        ditolak: 0,
      };
      countsByTech.set(item.technicianId, bucket);
    }

    bucket.total += 1;
    if (item.status === "MENUNGGU") bucket.menunggu += 1;
    else if (item.status === "DIPROSES") bucket.diproses += 1;
    else if (item.status === "SELESAI") bucket.selesai += 1;
    else if (item.status === "DITOLAK") bucket.ditolak += 1;
  }

  const technicianData = technicians.map((technician) => {
    const counts = countsByTech.get(technician.id) ?? {
      total: 0,
      menunggu: 0,
      diproses: 0,
      selesai: 0,
      ditolak: 0,
    };

    return {
      id: technician.id,
      name: technician.name,
      email: technician.email,
      createdAt: technician.createdAt.toISOString(),
      ...counts,
    };
  });

  const taskData = complaints.map((item) => {
    const { beforeMedia, afterMedia } = partitionComplaintMedia(item);
    return {
      id: item.id,
      title: item.title,
      category: item.category,
      description: item.description,
      location: item.location,
      priority: item.priority,
      status: item.status,
      technicianReport: item.technicianReport,
      response: item.response,
      createdAt: item.createdAt.toISOString(),
      updatedAt: item.updatedAt.toISOString(),
      reporterName: item.reporter.name,
      reporterEmail: item.reporter.email,
      technicianId: item.technician?.id ?? "",
      technicianName: item.technician?.name ?? "Belum ditugaskan",
      technicianEmail: item.technician?.email ?? "",
      facilityName: item.facility?.name ?? "",
      facilityLocation: item.facility?.location ?? "",
      beforeMedia,
      afterMedia,
    };
  });

  return {
    technicians: technicianData,
    tasks: taskData,
  };
}

export async function getStudentDashboardOverview(userId: string) {
  const [statusGroups, recentComplaints] = await Promise.all([
    prisma.complaint.groupBy({
      by: ["status"],
      where: { reporterId: userId },
      _count: { _all: true },
    }),
    prisma.complaint.findMany({
      where: { reporterId: userId },
      orderBy: { createdAt: "desc" },
      take: 5,
      select: {
        id: true,
        title: true,
        category: true,
        priority: true,
        location: true,
        status: true,
        createdAt: true,
        updatedAt: true,
      },
    }),
  ]);

  const summary = summarizeStatusCounts(statusGroups);

  return {
    total: summary.total,
    counts: {
      MENUNGGU: summary.menunggu,
      DIPROSES: summary.diproses,
      SELESAI: summary.selesai,
      DITOLAK: summary.ditolak,
    },
    recentComplaints: recentComplaints.map((item) => ({
      id: item.id,
      title: item.title,
      category: item.category,
      priority: item.priority,
      location: item.location,
      status: item.status,
      createdAt: item.createdAt.toISOString(),
      updatedAt: item.updatedAt.toISOString(),
    })),
  };
}

export async function getReporterComplaintHistory(
  user: { id: string; role: "MAHASISWA" | "DOSEN" }
) {
  const where = buildComplaintListWhere(user);

  const complaints = await prisma.complaint.findMany({
    where,
    orderBy: { createdAt: "desc" },
    select: {
      id: true,
      title: true,
      category: true,
      description: true,
      photoUrl: true,
      videoUrl: true,
      location: true,
      priority: true,
      status: true,
      response: true,
      technicianReport: true,
      createdAt: true,
      updatedAt: true,
      reporter: {
        select: {
          id: true,
          name: true,
          role: true,
        },
      },
      technician: {
        select: {
          name: true,
        },
      },
      activities: {
        orderBy: { createdAt: "asc" },
        select: complaintActivitySelect,
      },
      media: {
        orderBy: { createdAt: "asc" },
        select: complaintMediaSelect,
      },
    },
  });

  return complaints.map((item) => {
    const { beforeMedia, afterMedia } = partitionComplaintMedia(item);
    return toComplaintHistoryItem({
      id: item.id,
      title: item.title,
      category: item.category,
      description: item.description,
      photoUrl: item.photoUrl,
      videoUrl: item.videoUrl,
      location: item.location,
      priority: item.priority,
      status: item.status,
      response: item.response,
      technicianReport: item.technicianReport,
      createdAt: item.createdAt.toISOString(),
      updatedAt: item.updatedAt.toISOString(),
      activities: item.activities.map((activity) => ({
        ...activity,
        createdAt: activity.createdAt.toISOString(),
      })),
      technician: item.technician,
      reporter: item.reporter,
      beforeMedia,
      afterMedia,
    });
  });
}

export async function getDosenDashboardOverview() {
  const [statusGroups, recentComplaints] = await Promise.all([
    prisma.complaint.groupBy({
      by: ["status"],
      _count: { _all: true },
    }),
    prisma.complaint.findMany({
      take: 5,
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        title: true,
        category: true,
        priority: true,
        location: true,
        status: true,
        createdAt: true,
        reporter: {
          select: { name: true },
        },
        facility: {
          select: { name: true },
        },
      },
    }),
  ]);

  const summary = summarizeStatusCounts(statusGroups);

  return {
    total: summary.total,
    menunggu: summary.menunggu,
    diproses: summary.diproses,
    selesai: summary.selesai,
    ditolak: summary.ditolak,
    recentComplaints: recentComplaints.map((item) => ({
      id: item.id,
      title: item.title,
      category: item.category,
      priority: item.priority,
      location: item.location,
      reporter: item.reporter,
      facility: item.facility,
      status: item.status,
      createdAt: item.createdAt.toISOString(),
    })),
  };
}

export async function getDosenMonitoringComplaints() {
  const complaints = await prisma.complaint.findMany({
    orderBy: { createdAt: "desc" },
    select: {
      id: true,
      title: true,
      category: true,
      description: true,
      photoUrl: true,
      videoUrl: true,
      location: true,
      priority: true,
      status: true,
      response: true,
      technicianReport: true,
      createdAt: true,
      updatedAt: true,
      reporter: {
        select: {
          id: true,
          name: true,
          email: true,
          role: true,
        },
      },
      technician: {
        select: {
          id: true,
          name: true,
          email: true,
        },
      },
      facility: {
        select: {
          id: true,
          name: true,
          category: true,
          location: true,
        },
      },
      activities: {
        orderBy: { createdAt: "asc" },
        select: complaintActivitySelect,
      },
      media: {
        orderBy: { createdAt: "asc" },
        select: complaintMediaSelect,
      },
    },
  });

  return complaints.map((item) => {
    const { beforeMedia, afterMedia } = partitionComplaintMedia(item);
    return {
      id: item.id,
      title: item.title,
      category: item.category,
      description: item.description,
      location: item.location,
      priority: item.priority,
      status: item.status,
      response: item.response,
      technicianReport: item.technicianReport,
      photoUrl: item.photoUrl,
      videoUrl: item.videoUrl,
      createdAt: item.createdAt.toISOString(),
      updatedAt: item.updatedAt.toISOString(),
      reporter: item.reporter
        ? {
            name: item.reporter.name,
            email: item.reporter.email,
            role: item.reporter.role,
          }
        : null,
      technician: item.technician,
      facility: item.facility,
      activities: item.activities.map((activity) => ({
        ...activity,
        createdAt: activity.createdAt.toISOString(),
      })),
      beforeMedia,
      afterMedia,
    };
  });
}

const technicianPriorityOrder: Record<string, number> = {
  DARURAT: 0,
  TINGGI: 1,
  SEDANG: 2,
  RENDAH: 3,
};

export async function getTechnicianDashboardOverview(userId: string) {
  const where = buildComplaintListWhere({ id: userId, role: "TEKNISI" });

  const [statusGroups, activeTasks, recentTasks] = await Promise.all([
    prisma.complaint.groupBy({
      by: ["status"],
      where,
      _count: { _all: true },
    }),
    prisma.complaint.findMany({
      where: {
        ...where,
        status: { in: ["MENUNGGU", "DIPROSES"] },
      },
      orderBy: { createdAt: "asc" },
      select: {
        id: true,
        title: true,
        category: true,
        location: true,
        priority: true,
        status: true,
        createdAt: true,
        updatedAt: true,
        facility: {
          select: { location: true },
        },
      },
    }),
    prisma.complaint.findMany({
      where,
      orderBy: { updatedAt: "desc" },
      take: 5,
      select: {
        id: true,
        title: true,
        category: true,
        location: true,
        priority: true,
        status: true,
        createdAt: true,
        updatedAt: true,
        facility: {
          select: { location: true },
        },
      },
    }),
  ]);

  const summary = summarizeStatusCounts(statusGroups);

  const attentionTasks = activeTasks
    .map((task) => ({
      ...task,
      createdAt: task.createdAt.toISOString(),
      updatedAt: task.updatedAt.toISOString(),
    }))
    .sort((a, b) => {
      const byPriority =
        (technicianPriorityOrder[a.priority] ?? 4) -
        (technicianPriorityOrder[b.priority] ?? 4);
      return byPriority || a.createdAt.localeCompare(b.createdAt);
    })
    .slice(0, 5);

  return {
    summary,
    attentionTasks,
    recentTasks: recentTasks.map((task) => ({
      ...task,
      createdAt: task.createdAt.toISOString(),
      updatedAt: task.updatedAt.toISOString(),
    })),
  };
}

export async function getTechnicianAssignedTasks(userId: string) {
  const where = buildComplaintListWhere({ id: userId, role: "TEKNISI" });

  const complaints = await prisma.complaint.findMany({
    where,
    orderBy: { createdAt: "desc" },
    select: {
      id: true,
      title: true,
      category: true,
      description: true,
      photoUrl: true,
      videoUrl: true,
      location: true,
      priority: true,
      status: true,
      technicianReport: true,
      response: true,
      createdAt: true,
      updatedAt: true,
      reporter: {
        select: {
          id: true,
          name: true,
          role: true,
        },
      },
      facility: {
        select: {
          name: true,
          category: true,
          location: true,
        },
      },
      activities: {
        orderBy: { createdAt: "asc" },
        select: complaintActivitySelect,
      },
      media: {
        orderBy: { createdAt: "asc" },
        select: complaintMediaSelect,
      },
    },
  });

  return complaints.map((item) => {
    const createdAt = item.createdAt.toISOString();
    const { beforeMedia, afterMedia } = partitionComplaintMedia(item);
    return {
      id: item.id,
      title: item.title,
      category: item.category,
      description: item.description,
      photoUrl: item.photoUrl,
      videoUrl: item.videoUrl,
      location: item.location,
      priority: item.priority,
      status: item.status,
      technicianReport: item.technicianReport,
      response: item.response,
      createdAt,
      updatedAt: item.updatedAt.toISOString(),
      reporter: {
        name: item.reporter.name,
        role: item.reporter.role,
      },
      facility: item.facility,
      activities: item.activities.map((activity) => ({
        ...activity,
        createdAt: activity.createdAt.toISOString(),
      })),
      beforeMedia: resolveBeforeMediaFallback({
        id: item.id,
        photoUrl: item.photoUrl,
        videoUrl: item.videoUrl,
        createdAt,
        reporter: item.reporter,
        beforeMedia,
      }),
      afterMedia,
    };
  });
}

export async function getUserNotifications(userId: string, limit = 100) {
  const safeLimit = Math.max(1, Math.min(100, Math.floor(limit)));

  const [notifications, unreadCount] = await Promise.all([
    prisma.notification.findMany({
      where: { userId },
      take: safeLimit,
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        title: true,
        message: true,
        type: true,
        isRead: true,
        createdAt: true,
        complaint: {
          select: {
            id: true,
            title: true,
            status: true,
          },
        },
      },
    }),
    prisma.notification.count({
      where: {
        userId,
        isRead: false,
      },
    }),
  ]);

  return {
    notifications: notifications.map((item) => ({
      id: item.id,
      title: item.title,
      message: item.message,
      type: item.type,
      isRead: item.isRead,
      createdAt: item.createdAt.toISOString(),
      complaint: item.complaint,
    })),
    unreadCount,
  };
}
