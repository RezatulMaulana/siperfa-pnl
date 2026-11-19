const { PrismaClient } = require("@prisma/client");
const fs = require("fs");
const path = require("path");

const prisma = new PrismaClient();

function convertDate(value) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    throw new Error("Tanggal tidak valid: " + value);
  }
  return date;
}

async function main() {
  const file = path.join(
    process.cwd(),
    "prisma",
    "siperfa-sqlite-export.json"
  );

  const data = JSON.parse(fs.readFileSync(file, "utf8"));

  const expected = {
    users: 4,
    facilities: 5,
    complaints: 4,
    notifications: 16,
    complaintActivities: 5
  };

  for (const key of Object.keys(expected)) {
    if (!Array.isArray(data[key]) || data[key].length !== expected[key]) {
      throw new Error("Jumlah data " + key + " tidak sesuai.");
    }
  }

  await prisma.$transaction(async (tx) => {
    const counts = {
      users: await tx.user.count(),
      facilities: await tx.facility.count(),
      complaints: await tx.complaint.count(),
      notifications: await tx.notification.count(),
      complaintActivities: await tx.complaintActivity.count()
    };

    if (Object.values(counts).some(count => count !== 0)) {
      throw new Error(
        "Database MySQL tidak kosong. Impor dibatalkan: " +
        JSON.stringify(counts)
      );
    }

    await tx.user.createMany({
      data: data.users.map(row => ({
        id: row.id,
        name: row.name,
        email: row.email,
        password: row.password,
        role: row.role,
        createdAt: convertDate(row.createdAt)
      }))
    });

    await tx.facility.createMany({
      data: data.facilities.map(row => ({
        id: row.id,
        name: row.name,
        category: row.category,
        location: row.location,
        condition: row.condition,
        description: row.description,
        createdAt: convertDate(row.createdAt)
      }))
    });

    await tx.complaint.createMany({
      data: data.complaints.map(row => ({
        id: row.id,
        title: row.title,
        category: row.category,
        description: row.description,
        photoUrl: row.photoUrl,
        location: row.location,
        priority: row.priority,
        status: row.status,
        reporterId: row.reporterId,
        technicianId: row.technicianId,
        facilityId: row.facilityId,
        response: row.response,
        technicianReport: row.technicianReport,
        createdAt: convertDate(row.createdAt),
        updatedAt: convertDate(row.updatedAt)
      }))
    });

    await tx.notification.createMany({
      data: data.notifications.map(row => ({
        id: row.id,
        title: row.title,
        message: row.message,
        type: row.type,
        isRead: row.isRead,
        userId: row.userId,
        complaintId: row.complaintId,
        createdAt: convertDate(row.createdAt)
      }))
    });

    await tx.complaintActivity.createMany({
      data: data.complaintActivities.map(row => ({
        id: row.id,
        complaintId: row.complaintId,
        title: row.title,
        description: row.description,
        type: row.type,
        actorName: row.actorName,
        actorRole: row.actorRole,
        createdAt: convertDate(row.createdAt)
      }))
    });
  });

  console.log("\nIMPOR SQLITE KE MYSQL BERHASIL");
  console.log("User:", await prisma.user.count());
  console.log("Facility:", await prisma.facility.count());
  console.log("Complaint:", await prisma.complaint.count());
  console.log("Notification:", await prisma.notification.count());
  console.log("ComplaintActivity:", await prisma.complaintActivity.count());
}

main()
  .catch(error => {
    console.error("\nIMPOR GAGAL:", error.message);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });