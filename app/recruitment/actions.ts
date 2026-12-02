"use server";
import {cookies} from "next/headers";
import {redirect} from "next/navigation";
import {revalidatePath} from "next/cache";
import bcrypt from "bcryptjs";
import {z} from "zod";
import type {RowDataPacket,ResultSetHeader} from "mysql2/promise";
import {db,write} from "../../lib/db";
import {actor,gate,COOKIE,digest,token} from "../../lib/auth";
import {challenge} from "../../lib/candidate-auth";
import {transitionIssue} from "../../lib/workflow";
import {stages,allowed,validRejection} from "../../lib/pipeline";
export async function login(form:FormData){
 gate();
 const v=z.object({email:z.string().trim().email().max(254).toLowerCase(),password:z.string().min(1).max(72).refine(s=>Buffer.byteLength(s,"utf8")<=72)}).safeParse(Object.fromEntries(form));
 if(!v.success)redirect("/recruitment/login?error=1");
 if(!await challenge(form,"recruiter_login"))redirect("/recruitment/login?error=verification");
 const subject=digest(v.data.email);
 const connection=await db().getConnection().catch(()=>null);if(!connection){console.error("TALENT_AUTH recruiter database_unavailable");redirect("/recruitment/login?error=service")};let ok=false,serviceError=false;const raw=token();
 try{
 await connection.beginTransaction();
 await connection.execute("INSERT INTO login_limits(subject_hash,attempts,expires_at) VALUES(?,0,DATE_ADD(UTC_TIMESTAMP(),INTERVAL 15 MINUTE)) ON DUPLICATE KEY UPDATE attempts=IF(expires_at<=UTC_TIMESTAMP(),0,attempts),expires_at=IF(expires_at<=UTC_TIMESTAMP(),DATE_ADD(UTC_TIMESTAMP(),INTERVAL 15 MINUTE),expires_at)",[subject]);
 const [limits]=await connection.execute<RowDataPacket[]>("SELECT attempts FROM login_limits WHERE subject_hash=? FOR UPDATE",[subject]);
 if(Number(limits[0].attempts)<5){
 const [users]=await connection.execute<RowDataPacket[]>("SELECT id,password_hash FROM recruiters WHERE email=? AND active=1 FOR UPDATE",[v.data.email]);
 const user=users[0];const matches=await bcrypt.compare(v.data.password,user?.password_hash??"$2b$12$LQv3c1yqBWVHxkd0LHAkCOYyZI6o0YjZ6PCX8PjJmL86gT.Djy7C6");
 if(user&&matches){await connection.execute("INSERT INTO recruiter_sessions(token_hash,recruiter_id,expires_at) VALUES(?,?,DATE_ADD(UTC_TIMESTAMP(),INTERVAL 8 HOUR))",[digest(raw),user.id]);await connection.execute("DELETE FROM login_limits WHERE subject_hash=?",[subject]);await connection.execute("INSERT INTO workflow_audit(recruiter_id,action) VALUES(?,?)",[user.id,"login"]);ok=true;}
 else {console.warn("TALENT_AUTH recruiter credentials_rejected");await connection.execute("UPDATE login_limits SET attempts=attempts+1 WHERE subject_hash=?",[subject]);}
 }else console.warn("TALENT_AUTH recruiter rate_limited");
 await connection.commit();
 }catch{serviceError=true;try{await connection.rollback()}catch{}console.error("TALENT_AUTH recruiter transaction_failed")}finally{connection.release()}
 if(serviceError)redirect("/recruitment/login?error=service");
 if(!ok)redirect("/recruitment/login?error=1");
 (await cookies()).set(COOKIE,raw,{httpOnly:true,secure:process.env.NODE_ENV==="production",sameSite:"lax",path:"/recruitment",maxAge:28800});
 redirect("/recruitment/modules/dashboard");
}
export async function logout(){const store=await cookies();const raw=store.get(COOKIE)?.value;if(raw&&/^[a-f0-9]{64}$/.test(raw))await write("DELETE FROM recruiter_sessions WHERE token_hash=?",[digest(raw)]);store.set(COOKIE,"",{path:"/recruitment",maxAge:0,httpOnly:true,secure:process.env.NODE_ENV==="production",sameSite:"lax"});redirect("/recruitment/login")}
export async function createJob(form:FormData){
 const user=await actor();if(user.role!=="ADMIN")redirect("/recruitment/jobs?error=1");
 const v=z.object({title:z.string().trim().min(3).max(120),brand:z.enum(["Jojo Juice","Anna Saltbread","Guulak","JLY Dessert","JOJO Group"]),location:z.string().trim().min(2).max(120),employment:z.enum(["Full Time","Part Time","Contract","Internship"]),description:z.string().trim().min(20).max(5000)}).safeParse(Object.fromEntries(form));
 if(!v.success)redirect("/recruitment/jobs?error=1");
 const d=v.data;await write("INSERT INTO jobs(title,brand,location,employment,description,created_by) VALUES(?,?,?,?,?,?)",[d.title,d.brand,d.location,d.employment,d.description,user.id]);revalidatePath("/recruitment/jobs");redirect("/recruitment/jobs");
}
export async function jobStatus(form:FormData){
 const user=await actor();if(user.role!=="ADMIN")redirect("/recruitment/jobs?error=1");
 const v=z.object({id:z.coerce.number().int().positive().max(Number.MAX_SAFE_INTEGER),status:z.enum(["PUBLISHED","CLOSED"])}).safeParse(Object.fromEntries(form));
 if(!v.success)redirect("/recruitment/jobs?error=1");
 const result=await write("UPDATE jobs SET status=? WHERE id=? AND ((status IN ('DRAFT','CLOSED') AND ?='PUBLISHED') OR (status='PUBLISHED' AND ?='CLOSED'))",[v.data.status,v.data.id,v.data.status,v.data.status]);revalidatePath("/career");revalidatePath("/recruitment/jobs");redirect("/recruitment/jobs?"+(result.affectedRows===1?"ok":"error")+"=1");
}
export async function moveCandidate(form:FormData){
 const user=await actor();
 const v=z.object({id:z.coerce.number().int().positive().max(Number.MAX_SAFE_INTEGER),from:z.enum(stages),to:z.enum(stages),reason:z.string().trim().max(160).optional(),note:z.string().trim().max(500).optional()}).safeParse(Object.fromEntries(form));
 if(!v.success)return {ok:false,message:"Data perpindahan tidak valid."};
 const d=v.data;
 if(!allowed(d.from,d.to)||(d.to==="Rejected"&&!validRejection(d.reason,d.note)))return {ok:false,message:"Perpindahan atau alasan penolakan tidak valid."};
 const connection=await db().getConnection();let ok=false;let issue:string|null=null;
 try{await connection.beginTransaction();
 const [locked]=await connection.execute<RowDataPacket[]>("SELECT stage,candidate_id FROM applications WHERE id=? FOR UPDATE",[d.id]);
 if(locked[0]?.stage!==d.from){await connection.rollback();return {ok:false,message:"Status kandidat sudah berubah."}}
 const [interviews]=await connection.execute<RowDataPacket[]>("SELECT id FROM interviews WHERE application_id=? AND status='Completed' LIMIT 1",[d.id]);
 const [offers]=await connection.execute<RowDataPacket[]>("SELECT application_id FROM employment_offers WHERE application_id=? AND status='Accepted'",[d.id]);
 issue=transitionIssue(d.from,d.to,!!interviews.length,!!offers.length,d.reason,d.note);
 if(issue){await connection.rollback();return {ok:false,message:issue}}
 const [result]=await connection.execute<ResultSetHeader>("UPDATE applications SET stage=? WHERE id=? AND stage=?",[d.to,d.id,d.from]);
 if(result.affectedRows===1){
 if(d.to==="Rejected"){await connection.execute("UPDATE interviews SET status='Cancelled',note='Candidate rejected' WHERE application_id=? AND status='Scheduled'",[d.id]);await connection.execute("UPDATE employment_offers SET status='Expired' WHERE application_id=? AND status IN ('Draft','Sent')",[d.id]);}
 if(d.to==="Offering"){await connection.execute("UPDATE interviews SET status='Cancelled',note='Candidate moved to offering' WHERE application_id=? AND status='Scheduled'",[d.id]);}
 await connection.execute("INSERT INTO stage_events(application_id,recruiter_id,from_stage,to_stage,reason,note) VALUES(?,?,?,?,?,?)",[d.id,user.id,d.from,d.to,d.to==="Rejected"?d.reason||null:null,d.to==="Rejected"?d.note||null:null]);if(locked[0].candidate_id)await connection.execute("INSERT INTO candidate_notifications(candidate_id,title,message) VALUES(?,?,?)",[locked[0].candidate_id,"Status lamaran diperbarui","Status lamaran JT-"+d.id+": "+d.to]);ok=true}
 await connection.commit()}catch(error){await connection.rollback();throw error}finally{connection.release()}
 revalidatePath("/recruitment");revalidatePath("/recruitment/candidates/"+d.id);return {ok,message:ok?"Status kandidat berhasil disimpan.":"Status kandidat sudah berubah. Muat ulang data."};
}
