import {createHash,timingSafeEqual} from "node:crypto";
import mysql from "mysql2/promise";
import type {RowDataPacket} from "mysql2/promise";
import {S3Client,HeadBucketCommand} from "@aws-sdk/client-s3";
export const runtime="nodejs";
export const dynamic="force-dynamic";
export const maxDuration=30;
const headers={"Cache-Control":"private, no-store","X-Content-Type-Options":"nosniff"};
const hash=(v:string)=>createHash("sha256").update(v).digest();
const requiredTables=["applications","candidate_reviews","employment_offers","interviews","jobs","login_limits","onboarding_transfers","recruiter_sessions","recruiters","stage_events","talent_pool","workflow_audit","workspace_settings","candidate_accounts","candidate_profiles","candidate_sessions","candidate_documents","candidate_login_limits","candidate_notifications","candidate_recovery_tokens"];
function authorized(request:Request){
 const secret=process.env.TALENT_HEALTHCHECK_TOKEN;
 const provided=request.headers.get("authorization")??"";
 return process.env.VERCEL_ENV==="production"&&process.env.TALENT_ENABLED==="false"&&!!secret&&secret.length>=32&&timingSafeEqual(hash(provided),hash("Bearer "+secret));
}
async function database(){
 if(process.env.DB_NAME!=="jojo_recruitment"||process.env.DB_USER!=="jojotalent_app"||!process.env.DB_HOST||!process.env.DB_PASSWORD||!process.env.DB_SSL_CA) return false;
 const connection=await mysql.createConnection({host:process.env.DB_HOST,port:Number(process.env.DB_PORT||3306),user:process.env.DB_USER,password:process.env.DB_PASSWORD,database:process.env.DB_NAME,ssl:{ca:process.env.DB_SSL_CA,rejectUnauthorized:true,verifyIdentity:true},connectTimeout:8000});
 try{
  const [identity]=await connection.query<RowDataPacket[]>({sql:"SELECT DATABASE() AS db, CURRENT_USER() AS account",timeout:4000});
  const [tls]=await connection.query<RowDataPacket[]>({sql:"SHOW SESSION STATUS LIKE 'Ssl_cipher'",timeout:4000});
  const [tables]=await connection.query<RowDataPacket[]>({sql:"SELECT TABLE_NAME AS name FROM information_schema.tables WHERE TABLE_SCHEMA=DATABASE() AND TABLE_TYPE='BASE TABLE'",timeout:4000});
  const [admins]=await connection.query<RowDataPacket[]>({sql:"SELECT EXISTS(SELECT 1 FROM recruiters WHERE active=1 AND role='ADMIN') AS present",timeout:4000});
  const names=new Set(tables.map(t=>String(t.name)));
  return identity[0]?.db==="jojo_recruitment"&&String(identity[0]?.account).startsWith("jojotalent_app@")&&!!tls[0]?.Value&&requiredTables.every(t=>names.has(t))&&Number(admins[0]?.present)===1;
 }finally{await connection.end();}
}
async function storage(){
 const {R2_ACCOUNT_ID,R2_ACCESS_KEY_ID,R2_SECRET_ACCESS_KEY,R2_BUCKET_NAME}=process.env;
 if(!R2_ACCOUNT_ID||! /^[a-f0-9]{32}$/i.test(R2_ACCOUNT_ID)||!R2_ACCESS_KEY_ID||!R2_SECRET_ACCESS_KEY||R2_BUCKET_NAME!=="jojotalent-private")return false;
 const client=new S3Client({region:"auto",endpoint:"https://"+R2_ACCOUNT_ID+".r2.cloudflarestorage.com",credentials:{accessKeyId:R2_ACCESS_KEY_ID,secretAccessKey:R2_SECRET_ACCESS_KEY},maxAttempts:1});
 try{await client.send(new HeadBucketCommand({Bucket:R2_BUCKET_NAME}),{abortSignal:AbortSignal.timeout(8000)});return true;}finally{client.destroy();}
}
export async function POST(request:Request){
 if(!authorized(request))return new Response(null,{status:404,headers});
 const [mysqlOk,r2Ok]=await Promise.all([database().catch(()=>false),storage().catch(()=>false)]);
 const turnstileConfigured=!!process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY&&!!process.env.TURNSTILE_SECRET_KEY&&process.env.TURNSTILE_EXPECTED_HOSTNAME==="jojotalent.vercel.app";
 const identityConfigured=(process.env.CANDIDATE_NIK_HMAC_KEY?.length??0)>=32;
 const ok=mysqlOk&&r2Ok&&turnstileConfigured&&identityConfigured;
 return Response.json({ok,mysql:mysqlOk?"pass":"fail",r2HeadBucket:r2Ok?"pass":"fail",turnstileConfig:turnstileConfigured?"present":"missing",candidateIdentityConfig:identityConfigured?"present":"missing"},{status:ok?200:503,headers});
}
