import Sidebar from "./sidebar";import Navbar from "./navbar";
export default function DashboardShell({children,role="mahasiswa"}:{children:React.ReactNode;role?:string}){return <div className="shell"><Sidebar role={role}/><main className="main"><Navbar role={role}/><div className="content">{children}</div></main></div>}
