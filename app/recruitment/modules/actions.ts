"use server";
import {z} from "zod";
import {actor} from "../../../lib/auth";
import {db} from "../../../lib/db";
import {revalidatePath} from "next/cache";
import {redirect} from "next/navigation";
import type {RowDataPacket} from "mysql2/promise";
import {todayWib} from "../../../lib/presentation";
import {offerTransition} from "../../../lib/workflow";
const id=z.string().regex(/^[1-9][0-9]{0,14}$/);
const date=z.string().regex(/^\d{4}-\d{2}-\d{2}$/).refine(s=>{const d=new Date(s+"T00:00:00Z");return !isNaN(d.getTime())&&d.toISOString().slice(0,10)===s});
const short=z.string().trim().min(1).max(150);
const schema=z.discriminatedUnion("kind",[
 z.object({kind:z.literal("interview"),candidate:id,date,time:z.string().regex(/^(?:[01]\d|2[0-3]):[0-5]\d$/),interviewer:short,location:short}),
 z.object({kind:z.literal("interviewStatus"),candidate:id,record:id,status:z.enum(["Completed","No show","Cancelled"]),note:z.string().trim().min(1).max(1000)}),
 z.object({kind:z.literal("offer"),candidate:id,salary:z.coerce.number().int().positive().max(999999999999),placement:short,contract:z.enum(["PKWT","PKWTT"]),start:date}),
 z.object({kind:z.literal("offerStatus"),candidate:id,status:z.enum(["Sent","Accepted","Declined","Expired"])}),
 z.object({kind:z.literal("pool"),candidate:id,note:z.string().trim().min(1).max(500),consent:z.string().trim().min(1).max(200)}),
 z.object({kind:z.literal("poolRemove"),candidate:id}),
 z.object({kind:z.literal("onboarding"),candidate:id,company:short,placement:short,start:date,verified:z.literal("on")}),
 z.object({kind:z.literal("settings"),name:z.string().trim().min(1).max(100),retention:z.coerce.number().int().min(1).max(365)})
]);
const destinations={interview:"interviews",interviewStatus:"interviews",offer:"offers",offerStatus:"offers",pool:"pool",poolRemove:"pool",onboarding:"onboarding",settings:"settings"} as const;
export async function mutate(form:FormData){
 const user=await actor();const parsed=schema.safeParse(Object.fromEntries(form));if(!parsed.success){const kind=String(form.get("kind"));const dest=Object.hasOwn(destinations,kind)?destinations[kind as keyof typeof destinations]:"dashboard";redirect("/recruitment/modules/"+dest+"?error=1")}
 const d=parsed.data;const target="/recruitment/modules/"+destinations[d.kind];const conn=await db().getConnection();let ok=false;
 try{await conn.beginTransaction();
 if(d.kind==="settings"){if(user.role!=="ADMIN")throw Error("forbidden");await conn.execute("INSERT INTO workspace_settings(id,name,retention_days) VALUES(1,?,?) ON DUPLICATE KEY UPDATE name=VALUES(name),retention_days=VALUES(retention_days)",[d.name,d.retention]);}
 else{
 const [r]=await conn.execute<RowDataPacket[]>("SELECT stage,candidate_id FROM applications WHERE id=? FOR UPDATE",[d.candidate]);const stage=r[0]?.stage;if(!stage)throw Error("missing");
 switch(d.kind){
 case "interview": {if(stage!=="Interview")throw Error("stage");const [existing]=await conn.execute<RowDataPacket[]>("SELECT id FROM interviews WHERE application_id=? AND status='Scheduled'",[d.candidate]);if(existing.length)throw Error("already scheduled");const scheduled=new Date(d.date+"T"+d.time+":00+07:00");if(scheduled.getTime()<=Date.now())throw Error("past schedule");const at=scheduled.toISOString().slice(0,19).replace("T"," ");await conn.execute("INSERT INTO interviews(application_id,recruiter_id,scheduled_at,interviewer,location) VALUES(?,?,?,?,?)",[d.candidate,user.id,at,d.interviewer,d.location]);break}
 case "interviewStatus": {if(stage!=="Interview")throw Error("stage");const [i]=await conn.execute<RowDataPacket[]>("SELECT id FROM interviews WHERE id=? AND application_id=? AND status='Scheduled' AND (?='Cancelled' OR scheduled_at<=UTC_TIMESTAMP()) FOR UPDATE",[d.record,d.candidate,d.status]);if(!i.length)throw Error("state");await conn.execute("UPDATE interviews SET status=?,note=? WHERE id=?",[d.status,d.note,d.record]);break}
 case "offer": {if(stage!=="Offering"||d.start<todayWib())throw Error("stage or date");const [old]=await conn.execute<RowDataPacket[]>("SELECT status FROM employment_offers WHERE application_id=? FOR UPDATE",[d.candidate]);if(old.length){if(old[0].status!=="Draft")throw Error("Only drafts may be edited");await conn.execute("UPDATE employment_offers SET recruiter_id=?,salary=?,placement=?,contract_type=?,start_date=? WHERE application_id=? AND status='Draft'",[user.id,d.salary,d.placement,d.contract,d.start,d.candidate])}else await conn.execute("INSERT INTO employment_offers(application_id,recruiter_id,salary,placement,contract_type,start_date) VALUES(?,?,?,?,?,?)",[d.candidate,user.id,d.salary,d.placement,d.contract,d.start]);break;}
 case "offerStatus": {if(r[0].candidate_id&&["Accepted","Declined"].includes(d.status))throw Error("candidate response required");if(stage!=="Offering")throw Error("stage");const [o]=await conn.execute<RowDataPacket[]>("SELECT status FROM employment_offers WHERE application_id=? FOR UPDATE",[d.candidate]);if(!o.length||!offerTransition(o[0].status,d.status))throw Error("state");await conn.execute("UPDATE employment_offers SET status=? WHERE application_id=?",[d.status,d.candidate]);break}
 case "pool": if(stage!=="Rejected")throw Error("stage");await conn.execute("INSERT INTO talent_pool(application_id,recruiter_id,note,consent_reference) VALUES(?,?,?,?)",[d.candidate,user.id,d.note,d.consent]);break;
 case "poolRemove": await conn.execute("DELETE FROM talent_pool WHERE application_id=?",[d.candidate]);break;
 case "onboarding": if(user.role!=="ADMIN")throw Error("forbidden");if(stage!=="Hired")throw Error("stage");await conn.execute("INSERT INTO onboarding_transfers(application_id,company,placement,start_date,verified_by) VALUES(?,?,?,?,?)",[d.candidate,d.company,d.placement,d.start,user.id]);break;
 }if(r[0].candidate_id&&(d.kind==="interview"||d.kind==="interviewStatus"||d.kind==="offerStatus")){const message=d.kind==="interview"?"Jadwal interview tersedia.":d.kind==="interviewStatus"?"Status interview diperbarui.":"Status penawaran diperbarui.";await conn.execute("INSERT INTO candidate_notifications(candidate_id,title,message) VALUES(?,?,?)",[r[0].candidate_id,"Pembaruan lamaran JT-"+d.candidate,message]);}}
 await conn.execute("INSERT INTO workflow_audit(recruiter_id,application_id,action) VALUES(?,?,?)",[user.id,d.kind==="settings"?null:d.candidate,d.kind]);await conn.commit();ok=true;
 }catch{await conn.rollback()}finally{conn.release()}
 revalidatePath("/recruitment");redirect(target+(ok?"?ok=1":"?error=1"));
}
