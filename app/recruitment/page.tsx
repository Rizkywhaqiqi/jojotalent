import Link from "next/link";
import type {RowDataPacket} from "mysql2/promise";
import {actor} from "../../lib/auth";
import {rows} from "../../lib/db";
import {logout} from "./actions";
import {stages} from "../../lib/pipeline";
import type {Stage} from "../../lib/pipeline";
import RecruitmentBoard from "./board";
export const dynamic="force-dynamic";
type CandidateRow=RowDataPacket & {id:string|number;full_name:string;title:string;brand:string;cv_status:string;stage:Stage;rejected_from:string|null};
export default async function Page({searchParams}:{searchParams:Promise<{stage?:string;cursor?:string}>}){
 const user=await actor();const q=await searchParams;
 const selected=stages.find(s=>s===q.stage)??"Applied";const cursor=/^\d{1,15}$/.test(q.cursor??"")?Number(q.cursor):Number.MAX_SAFE_INTEGER;
 const [counts,groups]=await Promise.all([rows<RowDataPacket>("SELECT stage,COUNT(*) total FROM applications GROUP BY stage"),Promise.all(stages.map(s=>rows<CandidateRow>("SELECT a.id,a.full_name,a.stage,a.cv_status,j.title,j.brand,(SELECT e.from_stage FROM stage_events e WHERE e.application_id=a.id AND e.to_stage='Rejected' ORDER BY e.id DESC LIMIT 1) rejected_from FROM applications a JOIN jobs j ON j.id=a.job_id WHERE a.stage=? AND a.id<? ORDER BY a.id DESC LIMIT 25",[s,s===selected?cursor:Number.MAX_SAFE_INTEGER])))]);
 const columns=stages.map((stage,i)=>({stage,total:Number(counts.find(c=>c.stage===stage)?.total??0),next:groups[i].length===25?String(groups[i][24].id):null,candidates:groups[i].map(c=>({id:String(c.id),name:c.full_name,role:c.title,brand:c.brand,stage:c.stage,cvStatus:c.cv_status,rejectedFrom:c.rejected_from}))}));
 return <div className="shell"><aside className="sidebar"><div className="logo"><span>JT</span><div><strong>JOJO Talent</strong><small>Recruitment workspace</small></div></div><p className="nav-label">WORKSPACE</p><nav><Link className="nav-active" href="/recruitment">Recruitment Pipeline</Link><Link href="/recruitment/jobs">Manajemen lowongan</Link>{[["dashboard","Dashboard"],["applicants","Data Pelamar"],["interviews","Jadwal Interview"],["offers","Offering"],["pool","Talent Pool"],["onboarding","Onboarding"],["reports","Laporan"],["audit","Audit Log"],["settings","Pengaturan"]].map(([s,label])=><Link key={s} href={"/recruitment/modules/"+s}>{label}</Link>)}<Link href="/career">Career</Link></nav></aside><main><header><div><small>RECRUITMENT / WORKSPACE</small><h1>Recruitment Pipeline</h1><p>{user.role} · JOJO Talent</p></div><form action={logout}><button className="reject-button">Keluar</button></form></header><RecruitmentBoard columns={columns}/></main></div>
}
