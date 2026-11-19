const { PrismaClient } = require("@prisma/client");

const prisma = new PrismaClient();

async function main() {
  console.log("MENGUJI KONEKSI SIPERFA KE MYSQL...\n");

  const user = await prisma.user.count();
  const facility = await prisma.facility.count();
  const complaint = await prisma.complaint.count();
  const notification = await prisma.notification.count();
  const activity = await prisma.complaintActivity.count();

  console.log("KONEKSI MYSQL BERHASIL");
  console.log("User:", user);
  console.log("Facility:", facility);
  console.log("Complaint:", complaint);
  console.log("Notification:", notification);
  console.log("ComplaintActivity:", activity);
}

main()
  .catch((error) => {
    console.error("TES MYSQL GAGAL:", error.message);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
