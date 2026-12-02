import PipelineFilters from "./pipeline-filters";
import WorkspaceNav from "./workspace-nav";
import type {RowDataPacket} from "mysql2/promise";
import {actor} from "../../lib/auth";
import {rows} from "../../lib/db";

import {stages} from "../../lib/pipeline";
import type {Stage} from "../../lib/pipeline";
import RecruitmentBoard from "./board";
export const dynamic="force-dynamic";
type CandidateRow=RowDataPacket & {id:string|number;full_name:string;title:string;brand:string;cv_status:string;stage:Stage;rejected_from:string|null};
export default async function Page({searchParams}:{searchParams:Promise<{stage?:string;cursor?:string;q?:string;brand?:string}>}){
 const user=await actor();const q=await searchParams;
 const search=typeof q.q==="string"?q.q.trim().slice(0,100):"";const brand=typeof q.brand==="string"&&["Jojo Juice","Anna Saltbread","Guulak","JLY Dessert","JOJO Group"].includes(q.brand)?q.brand:"";const conditions:string[]=[];const values:string[]=[];if(search){conditions.push("(a.full_name LIKE ? OR j.title LIKE ?)");values.push("%"+search+"%","%"+search+"%")}if(brand){conditions.push("j.brand=?");values.push(brand)}const filter=conditions.length?" AND "+conditions.join(" AND "):"";
 const selected=stages.find(s=>s===q.stage)??"Applied";const cursor=/^\d{1,15}$/.test(q.cursor??"")?Number(q.cursor):Number.MAX_SAFE_INTEGER;
 const [counts,groups]=await Promise.all([rows<RowDataPacket>("SELECT a.stage,COUNT(*) total FROM applications a JOIN jobs j ON j.id=a.job_id WHERE 1=1"+filter+" GROUP BY a.stage",values),Promise.all(stages.map(s=>rows<CandidateRow>("SELECT a.id,a.full_name,a.stage,a.cv_status,j.title,j.brand,(SELECT e.from_stage FROM stage_events e WHERE e.application_id=a.id AND e.to_stage='Rejected' ORDER BY e.id DESC LIMIT 1) rejected_from FROM applications a JOIN jobs j ON j.id=a.job_id WHERE a.stage=? AND a.id<?"+filter+" ORDER BY a.id DESC LIMIT 25",[s,s===selected?cursor:Number.MAX_SAFE_INTEGER,...values])))]);
 const columns=stages.map((stage,i)=>({stage,total:Number(counts.find(c=>c.stage===stage)?.total??0),next:groups[i].length===25?String(groups[i][24].id):null,candidates:groups[i].map(c=>({id:String(c.id),name:c.full_name,role:c.title,brand:c.brand,stage:c.stage,cvStatus:c.cv_status,rejectedFrom:c.rejected_from}))}));
 return <div className="shell demo-shell"><WorkspaceNav/><main><header><div><small>RECRUITMENT / WORKSPACE</small><h1>Recruitment Pipeline</h1><p>{user.role} · JOJO Talent</p></div></header><PipelineFilters key={search+"|"+brand} initialSearch={search} initialBrand={brand}/><RecruitmentBoard columns={columns} filterQuery={new URLSearchParams({...(search?{q:search}:{}),...(brand?{brand}:{})}).toString()}/></main></div>
}
