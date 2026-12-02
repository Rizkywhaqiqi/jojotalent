import "server-only";
import {createHmac,createHash,randomBytes} from "node:crypto";
import {cookies} from "next/headers";
import {redirect} from "next/navigation";
import {gate} from "./auth";
import {rows} from "./db";
import type {RowDataPacket} from "mysql2/promise";
export const candidateCookie="jojo_candidate_session";
export function nikDigest(nik:string){const key=process.env.CANDIDATE_NIK_HMAC_KEY;if(!key||key.length<32)throw Error("Candidate identity configuration missing");return createHmac("sha256",key).update("nik:"+nik).digest("hex")}
export const sessionDigest=(raw:string)=>createHash("sha256").update(raw).digest("hex");
export const newToken=()=>randomBytes(32).toString("hex");
export async function candidate(){gate();const raw=(await cookies()).get(candidateCookie)?.value;if(!raw||! /^[a-f0-9]{64}$/.test(raw))return null;const [a]=await rows<RowDataPacket>("SELECT a.id FROM candidate_accounts a JOIN candidate_sessions s ON s.candidate_id=a.id WHERE s.token_hash=UNHEX(?) AND s.expires_at>UTC_TIMESTAMP() AND a.active=1",[sessionDigest(raw)]);return a?String(a.id):null}
export async function requireCandidate(){const id=await candidate();if(!id)redirect("/login");return id}
export async function challenge(form:FormData,action:string){const token=form.get("cf-turnstile-response"),secret=process.env.TURNSTILE_SECRET_KEY,host=process.env.TURNSTILE_EXPECTED_HOSTNAME;if(typeof token!=="string"||token.length>2048||!secret||!host)return false;const r=await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify",{method:"POST",body:new URLSearchParams({secret,response:token}),cache:"no-store",signal:AbortSignal.timeout(5000)}).then(r=>r.json()).catch(()=>null);return !!r?.success&&r.action===action&&r.hostname===host}
