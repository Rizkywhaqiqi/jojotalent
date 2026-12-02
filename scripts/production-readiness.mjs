import mysql from "mysql2/promise";
import {S3Client,PutObjectCommand,GetObjectCommand,DeleteObjectCommand} from "@aws-sdk/client-s3";
import {randomUUID,randomBytes,createHmac} from "node:crypto";
import bcrypt from "bcryptjs";
import assert from "node:assert/strict";
// Production builds only, while disabled. No credentials or PII in output.
if(process.env.VERCEL_ENV==="production"&&process.env.TALENT_ENABLED==="false"){
 const e=process.env;
 const tables=["applications","candidate_reviews","employment_offers","interviews","jobs","login_limits","onboarding_transfers","recruiter_sessions","recruiters","stage_events","talent_pool","workflow_audit","workspace_settings","candidate_accounts","candidate_profiles","candidate_sessions","candidate_documents","candidate_login_limits","candidate_notifications","candidate_recovery_tokens"];
 async function database(){
  assert.equal(e.DB_NAME,"jojo_recruitment");assert.equal(e.DB_USER,"jojotalent_app");assert.ok(e.DB_HOST&&e.DB_PASSWORD&&e.DB_SSL_CA);
  const c=await mysql.createConnection({host:e.DB_HOST,port:Number(e.DB_PORT),user:e.DB_USER,password:e.DB_PASSWORD,database:e.DB_NAME,ssl:{ca:e.DB_SSL_CA,rejectUnauthorized:true,verifyIdentity:true},connectTimeout:8000});
  try{
   const [[identity]]=await c.query({sql:"SELECT DATABASE() db,CURRENT_USER() account",timeout:4000});assert.equal(identity.db,"jojo_recruitment");assert.ok(identity.account.startsWith("jojotalent_app@"));
   const [[tls]]=await c.query({sql:"SHOW SESSION STATUS LIKE 'Ssl_cipher'",timeout:4000});assert.ok(tls.Value);
   const [rows]=await c.query({sql:"SELECT TABLE_NAME name FROM information_schema.tables WHERE TABLE_SCHEMA=DATABASE() AND TABLE_TYPE='BASE TABLE'",timeout:4000});assert.ok(tables.every(t=>rows.some(r=>r.name===t)));
   const [[admin]]=await c.query({sql:"SELECT EXISTS(SELECT 1 FROM recruiters WHERE active=1 AND role='ADMIN') present",timeout:4000});assert.equal(Number(admin.present),1);
   console.log("TALENT_READINESS database_tls_and_schema PASS");
   // All synthetic writes rolled back. No job or recruiter created; no existing rows modified.
   const nik=createHmac("sha256",randomBytes(32)).update("synthetic-"+randomUUID()).digest("hex");
   const hash=await bcrypt.hash(randomUUID(),12);
   await c.beginTransaction();
   try{
    const [a]=await c.execute("INSERT INTO candidate_accounts(nik_hash,password_hash,privacy_version) VALUES(UNHEX(?),?,'ci-synthetic')",[nik,hash]);
    await c.execute("INSERT INTO candidate_profiles(candidate_id,full_name,phone) VALUES(?,'Synthetic readiness test','0000000000')",[a.insertId]);
    await assert.rejects(c.execute("INSERT INTO candidate_accounts(nik_hash,password_hash,privacy_version) VALUES(UNHEX(?),?,'ci-synthetic')",[nik,hash]),{code:"ER_DUP_ENTRY"});
    const [d]=await c.execute("INSERT INTO candidate_documents(candidate_id,object_key,size_bytes) VALUES(?,?,10)",[a.insertId,"readiness/"+randomUUID()+".pdf"]);
    assert.ok(d.insertId);
   }finally{await c.rollback()}
   const [[after]]=await c.execute("SELECT COUNT(*) n FROM candidate_accounts WHERE nik_hash=UNHEX(?)",[nik]);assert.equal(Number(after.n),0);
   console.log("TALENT_READINESS synthetic_candidate_rollback PASS");
  }finally{await c.end()}
 }
 async function storage(){
  assert.equal(e.R2_BUCKET_NAME,"jojotalent-private");assert.ok(/^[a-f0-9]{32}$/i.test(e.R2_ACCOUNT_ID??"")&&e.R2_ACCESS_KEY_ID&&e.R2_SECRET_ACCESS_KEY);
  const s=new S3Client({region:"auto",endpoint:"https://"+e.R2_ACCOUNT_ID+".r2.cloudflarestorage.com",credentials:{accessKeyId:e.R2_ACCESS_KEY_ID,secretAccessKey:e.R2_SECRET_ACCESS_KEY},maxAttempts:1});
  const Key="readiness/"+randomUUID()+".txt",Bucket=e.R2_BUCKET_NAME,body=randomBytes(32);const opts=()=>({abortSignal:AbortSignal.timeout(8000)});
  try{try{await s.send(new PutObjectCommand({Bucket,Key,Body:body,ContentType:"application/octet-stream"}),opts());const r=await s.send(new GetObjectCommand({Bucket,Key}),opts());assert.deepEqual(Buffer.from(await r.Body.transformToByteArray()),body)}finally{await s.send(new DeleteObjectCommand({Bucket,Key}),opts())}console.log("TALENT_READINESS r2_write_read_delete PASS")}finally{s.destroy()}
 }
 async function turnstile(){
  assert.ok(e.NEXT_PUBLIC_TURNSTILE_SITE_KEY&&e.TURNSTILE_SECRET_KEY);assert.equal(e.TURNSTILE_EXPECTED_HOSTNAME,"jojotalent.vercel.app");
  const r=await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify",{method:"POST",body:new URLSearchParams({secret:e.TURNSTILE_SECRET_KEY,response:"invalid-readiness-token"}),signal:AbortSignal.timeout(8000)});
  assert.ok(r.ok);const j=await r.json();assert.equal(j.success,false);assert.ok(!j["error-codes"]?.includes("invalid-input-secret")&&!j["error-codes"]?.includes("missing-input-secret"));assert.ok(j["error-codes"]?.includes("invalid-input-response"));
  console.log("TALENT_READINESS turnstile_invalid_token_rejected PASS");
 }
 const checks=await Promise.allSettled([database(),storage(),turnstile()]);
 for(let i=0;i<checks.length;i++){if(checks[i].status==="rejected"){const code=checks[i].reason?.code;console.error("TALENT_READINESS "+["database","r2","turnstile"][i]+" FAIL "+(typeof code==="string"&&/^[A-Z0-9_]+$/.test(code)?code:"CHECK_FAILED"));process.exitCode=1}}
 if(process.exitCode)process.exit(1);
 console.log("TALENT_READINESS connectivity PASS; public activation NOT authorized by this check");
}
