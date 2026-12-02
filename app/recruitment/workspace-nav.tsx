"use client";
import {JojoMark} from "../brand-identity";
import Link from "next/link";
import {LayoutDashboard,BriefcaseBusiness,Columns3,Users,CalendarDays,FileText,ContactRound,UserRoundPlus,ChartNoAxesCombined,Globe,History,Settings,LogOut,Menu,X} from "lucide-react";
import {useState} from "react";
import {usePathname} from "next/navigation";
import {logout} from "./actions";
const groups=[["WORKSPACE", [["/recruitment/modules/dashboard","Dashboard"],["/recruitment/jobs","Manajemen Lowongan"],["/recruitment","Recruitment Pipeline"],["/recruitment/modules/applicants","Data Pelamar"]]],["SELEKSI",[["/recruitment/modules/interviews","Jadwal Interview"],["/recruitment/modules/offers","Offering"],["/recruitment/modules/pool","Talent Pool"],["/recruitment/modules/onboarding","Onboarding"]]],["ADMINISTRASI",[["/recruitment/modules/reports","Laporan"],["/career","Career Page"],["/recruitment/modules/audit","Audit Log"],["/recruitment/modules/settings","Pengaturan"]]]] as const;
const icons=[LayoutDashboard,BriefcaseBusiness,Columns3,Users,CalendarDays,FileText,ContactRound,UserRoundPlus,ChartNoAxesCombined,Globe,History,Settings];
const iconMap=new Map<string,(typeof icons)[number]>();
let iconIndex=0;for(const [,items] of groups){for(const [url] of items){iconMap.set(url,icons[iconIndex++]??Globe)}}
export default function WorkspaceNav(){const path=usePathname();const [open,setOpen]=useState(false);return <aside className={"sidebar live-sidebar "+(open?"mobile-open":"")}><div className="logo"><JojoMark/><div><strong>JOJO Talent</strong><small>Recruitment workspace</small></div></div><button className="mobile-menu" aria-label="Menu HR" aria-expanded={open} onClick={()=>setOpen(!open)}>{open?<X size={20}/>:<Menu size={20}/>}</button><div className="demo-navigation">{groups.map(([label,items])=><div key={label}><p className="nav-label">{label}</p><nav aria-label={label}>{items.map(([url,name])=>{const Icon=iconMap.get(url)??Globe;return <Link key={url} href={url} onClick={()=>setOpen(false)} aria-current={path===url?"page":undefined} className={path===url?"nav-active":""}><Icon size={18}/>{name}</Link>})}</nav></div>)}<form action={logout}><button className="nav-logout"><LogOut size={17}/> Keluar</button></form></div></aside>}
