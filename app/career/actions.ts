"use server";
import {redirect} from "next/navigation";
import {randomUUID} from "node:crypto";
import {z} from "zod";
import {gate} from "../../lib/auth";
import {rows,write} from "../../lib/db";
import {quarantine,remove} from "../../lib/cv";
import type {RowDataPacket} from "mysql2/promise";
export async function apply(form:FormData){
 gate();
 const d=z.object({job:z.string().regex(/^\d{1,15}$/),name:z.string().trim().min(2).max(150),email:z.string().trim().email().max(254).toLowerCase(),phone:z.string().trim().regex(/^[+0-9 ()-]{7,30}$/),consent:z.literal("on"),"cf-turnstile-response":z.string().min(1).max(2048)}).safeParse(Object.fromEntries(form));
 if(!d.success)redirect("/career");
 const v=d.data;const fail="/career/"+v.job+"?error=1";const secret=process.env.TURNSTILE_SECRET_KEY;const expectedHost=process.env.TURNSTILE_EXPECTED_HOSTNAME;if(!secret||!expectedHost)redirect(fail);
 const challenge=await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify",{method:"POST",body:new URLSearchParams({secret,response:v["cf-turnstile-response"]}),cache:"no-store",signal:AbortSignal.timeout(5000)}).then(r=>r.json()).catch(()=>null);
 if(!challenge?.success||challenge.action!=="apply"||challenge.hostname!==expectedHost)redirect(fail);
 const file=form.get("cv");if(!(file instanceof File)||file.size<5||file.size>1572864||file.type!=="application/pdf")redirect(fail);
 const bytes=new Uint8Array(await file.arrayBuffer());if(new TextDecoder().decode(bytes.slice(0,5))!=="%PDF-")redirect(fail);
 const [job]=await rows<RowDataPacket>("SELECT id FROM jobs WHERE id=? AND status='PUBLISHED'",[v.job]);if(!job)redirect(fail);
 const key="quarantine/"+randomUUID()+".pdf";let uploaded=false;let ok=false;
 try{await quarantine(key,bytes);uploaded=true;const r=await write("INSERT INTO applications(job_id,full_name,email,phone,cv_key) SELECT id,?,?,?,? FROM jobs WHERE id=? AND status='PUBLISHED'",[v.name,v.email,v.phone,key,v.job]);ok=r.affectedRows===1}catch{ok=false}
 if(!ok&&uploaded){try{await remove(key)}catch{console.error("Recruitment quarantine cleanup required")}}
 redirect(ok?"/career/"+v.job+"?ok=1":fail);
}
