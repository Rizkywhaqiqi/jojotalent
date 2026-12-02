import test from "node:test";
import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import {createHmac,randomBytes,createHash} from "node:crypto";
import mysql from "mysql2/promise";
import bcrypt from "bcryptjs";
test("isolated MySQL 8.4 migrations, identity and application constraints", async()=>{
 assert.equal(process.env.TALENT_CI_DATABASE,"1","CI-only test; never point this at production");
 const c=await mysql.createConnection({host:"127.0.0.1",port:3306,user:"ci_talent",password:"ci-talent-local-only",database:"jojo_recruitment",multipleStatements:true,ssl:{ca:await readFile(process.env.TALENT_CI_CA,"utf8"),rejectUnauthorized:true,verifyIdentity:false}});
 try{
  const [[tls]]=await c.query("SHOW SESSION STATUS LIKE 'Ssl_cipher'");assert.ok(tls.Value,"CI connection must use TLS");
  const [[before]]=await c.query("SELECT COUNT(*) AS n FROM information_schema.tables WHERE table_schema=DATABASE()");
  assert.equal(Number(before.n),0,"requires an empty disposable database");
  for(const f of ["001_recruitment.sql","002_candidate_review.sql","003_workflow.sql","004_candidate_portal.sql","005_cv_available.sql"]) await c.query(await readFile(new URL("../database/"+f,import.meta.url),"utf8"));
  const [[count]]=await c.query("SELECT COUNT(*) AS n FROM information_schema.tables WHERE table_schema=DATABASE() AND table_type='BASE TABLE'");
  assert.equal(Number(count.n),20);
  const h=await bcrypt.hash("CI-only-password",4);assert.equal(await bcrypt.compare("CI-only-password",h),true);
  const key=randomBytes(32);const dig=n=>createHmac("sha256",key).update("nik:"+n).digest("hex");
  const [a]=await c.execute("INSERT INTO candidate_accounts(nik_hash,password_hash,privacy_version) VALUES(UNHEX(?),?,'test')",[dig("0000000000000001"),h]);
  await assert.rejects(c.execute("INSERT INTO candidate_accounts(nik_hash,password_hash,privacy_version) VALUES(UNHEX(?),?,'test')",[dig("0000000000000001"),h]),{code:"ER_DUP_ENTRY"});
  const [b]=await c.execute("INSERT INTO candidate_accounts(nik_hash,password_hash,privacy_version) VALUES(UNHEX(?),?,'test')",[dig("0000000000000002"),h]);
  await c.execute("INSERT INTO candidate_profiles(candidate_id,full_name,phone,email) VALUES(?,?,?,?),(?,?,?,?)",[a.insertId,"Synthetic A","0800000000","a@example.invalid",b.insertId,"Synthetic B","0800000001","b@example.invalid"]);
  const [r]=await c.execute("INSERT INTO recruiters(email,password_hash,role) VALUES('hr@example.invalid',?,'ADMIN')",[h]);
  const [j]=await c.execute("INSERT INTO jobs(title,brand,location,employment,description,status,created_by) VALUES('Test Job','JOJO Group','Test','Full Time','Synthetic job for integration test','PUBLISHED',?)",[r.insertId]);
  const [d]=await c.execute("INSERT INTO candidate_documents(candidate_id,object_key,size_bytes,scan_status) VALUES(?, 'cv/test-a.pdf',10,'AVAILABLE')",[a.insertId]);
  await assert.rejects(c.execute("INSERT INTO candidate_documents(candidate_id,object_key,size_bytes) VALUES(?,'quarantine/test-large.pdf',1572865)",[a.insertId]),{code:"ER_CHECK_CONSTRAINT_VIOLATED"});
  const q="INSERT INTO applications(job_id,candidate_id,candidate_document_id,full_name,email,phone,cv_key,cv_status) VALUES(?,?,?,?,?,?,?,'AVAILABLE')";
  await assert.rejects(c.execute(q,[j.insertId,b.insertId,d.insertId,"B","b@example.invalid","0800000001","cv/test-a.pdf"]),{code:"ER_NO_REFERENCED_ROW_2"});
  const [app]=await c.execute(q,[j.insertId,a.insertId,d.insertId,"A","a@example.invalid","0800000000","cv/test-a.pdf"]);
  await assert.rejects(c.execute(q,[j.insertId,a.insertId,d.insertId,"A","a2@example.invalid","0800000000","cv/test-a.pdf"]),{code:"ER_DUP_ENTRY"});
  const download="SELECT d.object_key FROM applications a JOIN candidate_documents d ON d.id=a.candidate_document_id AND d.candidate_id=a.candidate_id AND d.object_key=a.cv_key WHERE a.id=? AND a.cv_status IN ('AVAILABLE','CLEAN') AND d.scan_status IN ('AVAILABLE','CLEAN')";const [available]=await c.execute(download,[app.insertId]);assert.equal(available.length,1);await c.execute("UPDATE candidate_documents SET scan_status='REJECTED' WHERE id=?",[d.insertId]);const [blocked]=await c.execute(download,[app.insertId]);assert.equal(blocked.length,0);await c.execute("UPDATE candidate_documents SET scan_status='AVAILABLE' WHERE id=?",[d.insertId]);const [none]=await c.execute("SELECT id FROM applications WHERE id=? AND candidate_id=?",[app.insertId,b.insertId]);assert.equal(none.length,0);
  const raw=randomBytes(32).toString("hex"),digest=createHash("sha256").update(raw).digest("hex");
  await c.execute("INSERT INTO candidate_sessions(token_hash,candidate_id,expires_at) VALUES(UNHEX(?),?,DATE_ADD(UTC_TIMESTAMP(),INTERVAL 8 HOUR))",[digest,a.insertId]);
  const [session]=await c.execute("SELECT candidate_id FROM candidate_sessions WHERE token_hash=UNHEX(?) AND expires_at>UTC_TIMESTAMP()",[digest]);assert.equal(String(session[0].candidate_id),String(a.insertId));
  await c.execute("UPDATE candidate_sessions SET expires_at=UTC_TIMESTAMP() WHERE token_hash=UNHEX(?)",[digest]);const [expired]=await c.execute("SELECT candidate_id FROM candidate_sessions WHERE token_hash=UNHEX(?) AND expires_at>UTC_TIMESTAMP()",[digest]);assert.equal(expired.length,0);
  await c.beginTransaction();await c.execute("UPDATE applications SET stage='Screening' WHERE id=?",[app.insertId]);await c.rollback();const [[stage]]=await c.execute("SELECT stage FROM applications WHERE id=?",[app.insertId]);assert.equal(stage.stage,"Applied");
 }finally{await c.end()}
});
