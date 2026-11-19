import { prisma } from "@/lib/prisma";
export const getComplaints=()=>prisma.complaint.findMany({include:{reporter:true,facility:true,technician:true},orderBy:{createdAt:"desc"}});
export const getComplaintStats=async()=>{
 const [total,waiting,process,done,facilities,users]=await Promise.all([
 prisma.complaint.count(),prisma.complaint.count({where:{status:"MENUNGGU"}}),
 prisma.complaint.count({where:{status:"DIPROSES"}}),prisma.complaint.count({where:{status:"SELESAI"}}),
 prisma.facility.count(),prisma.user.count()]);
 return {total,waiting,process,done,facilities,users};
};
