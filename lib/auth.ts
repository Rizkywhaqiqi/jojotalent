import "server-only";
import {cookies} from "next/headers";
import {redirect,notFound} from "next/navigation";
import {createHash,randomBytes} from "node:crypto";
import {enabled,rows} from "./db";
import type {RowDataPacket} from "mysql2/promise";
export const COOKIE="jojo_talent_session";
export const digest=(s:string)=>createHash("sha256").update(s).digest("hex");
export const token=()=>randomBytes(32).toString("hex");
export function gate(){if(!enabled()||process.env.VERCEL_ENV==="preview")notFound()}
export async function actor(){
 gate();const raw=(await cookies()).get(COOKIE)?.value;
 if(!raw||!/^[a-f0-9]{64}$/.test(raw))redirect("/recruitment/login");
 const [user]=await rows<RowDataPacket & {id:number;role:"ADMIN"|"RECRUITER";email:string}>("SELECT r.id,r.role,r.email FROM recruiter_sessions s JOIN recruiters r ON r.id=s.recruiter_id WHERE s.token_hash=? AND s.expires_at>UTC_TIMESTAMP() AND r.active=1",[digest(raw)]);
 if(!user)redirect("/recruitment/login");return user;
}
