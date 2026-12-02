"use server";
import {z} from "zod";
import type {RowDataPacket} from "mysql2/promise";
import {actor} from "../../lib/auth";
import {rows,db} from "../../lib/db";
import {stages,terminal} from "../../lib/pipeline";
import type {ReviewDetail} from "../../lib/review";
const idSchema=z.string().regex(/^[1-9][0-9]{0,14}$/);
export async function loadReview(id:string):Promise<ReviewDetail|null>{
 await actor();if(!idSchema.safeParse(id).success)return null;
 const [c]=await rows<RowDataPacket>("SELECT a.id,a.full_name,a.email,a.phone,a.stage,a.cv_status,a.created_at,j.title,j.brand FROM applications a JOIN jobs j ON j.id=a.job_id WHERE a.id=?",[id]);if(!c)return null;
 const [history,reviews]=await Promise.all([rows<RowDataPacket>("SELECT s.from_stage,s.to_stage,s.reason,s.note,s.created_at,r.email FROM stage_events s JOIN recruiters r ON r.id=s.recruiter_id WHERE application_id=? ORDER BY s.id DESC LIMIT 100",[id]),rows<RowDataPacket>("SELECT v.id,v.stage,v.qualification,v.experience,v.communication,v.readiness,v.competency,v.note,v.created_at,r.email FROM candidate_reviews v JOIN recruiters r ON r.id=v.recruiter_id WHERE application_id=? ORDER BY v.id DESC LIMIT 100",[id])]);
 return {id:String(c.id),name:c.full_name,email:c.email,phone:c.phone,role:c.title,brand:c.brand,stage:c.stage,cvStatus:c.cv_status,createdAt:c.created_at,history:history.map(h=>({from:h.from_stage,to:h.to_stage,reason:h.reason,note:h.note,at:h.created_at,recruiter:h.email})),reviews:reviews.map(v=>({id:String(v.id),stage:v.stage,scores:[v.qualification,v.experience,v.communication,v.readiness,v.competency].map(Number),note:v.note,at:v.created_at,recruiter:v.email}))}
}
export async function saveReview(input:unknown){
 const user=await actor();const parsed=z.object({id:idSchema,stage:z.enum(stages),scores:z.array(z.number().int().min(1).max(5)).length(5),note:z.string().trim().max(1000)}).safeParse(input);
 if(!parsed.success||terminal(parsed.data.stage))return {ok:false,message:"Penilaian tidak valid."};
 const d=parsed.data;const conn=await db().getConnection();let ok=false;
 try{await conn.beginTransaction();const [r]=await conn.execute<RowDataPacket[]>("SELECT stage FROM applications WHERE id=? FOR UPDATE",[d.id]);if(r[0]?.stage===d.stage){await conn.execute("INSERT INTO candidate_reviews(application_id,recruiter_id,stage,qualification,experience,communication,readiness,competency,note) VALUES(?,?,?,?,?,?,?,?,?)",[d.id,user.id,d.stage,...d.scores,d.note]);ok=true}await conn.commit()}catch(e){await conn.rollback();throw e}finally{conn.release()}
 return {ok,message:ok?"Penilaian tersimpan.":"Tahap kandidat berubah. Buka ulang review."};
}
