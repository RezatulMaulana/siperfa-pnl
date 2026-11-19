import {LucideIcon} from "lucide-react";
export default function StatCard({label,value,note,Icon}:{label:string;value:string|number;note:string;Icon:LucideIcon}){return <div className="stat"><div className="stat-top"><span>{label}</span><span className="stat-icon"><Icon size={18}/></span></div><strong>{value}</strong><small>{note}</small></div>}
