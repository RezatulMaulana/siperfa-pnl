import { PrismaClient, Role } from "@prisma/client";
import bcrypt from "bcryptjs";
const prisma = new PrismaClient();
async function main(){
 const password=await bcrypt.hash("Siperfa123!",10);
 for(const [name,email,role] of [
  ["Administrator SIPERFA","admin@siperfa.pnl.ac.id",Role.ADMIN],
  ["Mahasiswa Demo","mahasiswa@pnl.ac.id",Role.MAHASISWA],
  ["Dosen Demo","dosen@pnl.ac.id",Role.DOSEN],
  ["Teknisi Demo","teknisi@pnl.ac.id",Role.TEKNISI]
 ] as const){await prisma.user.upsert({where:{email},update:{},create:{name,email,role,password}})}
 const count=await prisma.facility.count();
 if(!count) await prisma.facility.createMany({data:[
  {name:"Proyektor",location:"Lab Jaringan Komputer",condition:"RUSAK"},
  {name:"Pendingin Ruangan (AC)",location:"Ruang 203",condition:"BAIK"},
  {name:"Komputer Laboratorium",location:"Lab Multimedia",condition:"PERLU PERAWATAN"},
  {name:"Lampu Ruangan",location:"Ruang 105",condition:"BAIK"}
 ]});
}
main().finally(()=>prisma.$disconnect());
