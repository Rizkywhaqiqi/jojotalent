"use client";
import {JojoMark} from "../brand-identity";
import Link from "next/link";
import {usePathname} from "next/navigation";
import {useState} from "react";
import {LayoutDashboard,UserRound,BriefcaseBusiness,ClipboardList,CalendarDays,FileText,Bell,LogOut,Menu,X} from "lucide-react";
import {logout} from "./actions";
const links=[["/candidate","Dashboard",LayoutDashboard],["/candidate/profile","Profil & CV",UserRound],["/career","Lowongan",BriefcaseBusiness],["/candidate/applications","Lamaran saya",ClipboardList],["/candidate/interviews","Interview",CalendarDays],["/candidate/offers","Penawaran",FileText],["/candidate/notifications","Notifikasi",Bell]] as const;
export default function CandidateNav(){const path=usePathname();const [open,setOpen]=useState(false);return <aside className={"sidebar candidate-sidebar "+(open?"mobile-open":"")}><div className="nav-brand-row"><Link className="logo" href="/candidate"><JojoMark/><div><strong>JOJO Talent</strong><small>Portal karier</small></div></Link><button type="button" className="mobile-menu" aria-label="Menu kandidat" aria-expanded={open} onClick={()=>setOpen(!open)}>{open?<X size={20}/>:<Menu size={20}/>}</button></div><div className="demo-navigation"><p className="nav-label">KARIER SAYA</p><nav aria-label="Navigasi kandidat">{links.map(([href,label,Icon])=><Link key={href} href={href} aria-current={path===href?"page":undefined} className={path===href?"nav-active":""} onClick={()=>setOpen(false)}><Icon size={18}/>{label}</Link>)}</nav><form action={logout}><button className="nav-logout"><LogOut size={17}/> Keluar</button></form></div></aside>}
