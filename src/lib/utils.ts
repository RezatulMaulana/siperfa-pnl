export const formatDate=(date:string|Date)=>new Intl.DateTimeFormat("id-ID",{dateStyle:"medium",timeStyle:"short"}).format(new Date(date));
export const statusLabel=(s:string)=>({MENUNGGU:"Menunggu",DIPROSES:"Diproses",SELESAI:"Selesai",DITOLAK:"Ditolak"}[s]||s);
