import CVPreview from "../../cv-preview";
import Link from "next/link";
import {notFound} from "next/navigation";
import type {RowDataPacket} from "mysql2/promise";
import {actor} from "../../../../lib/auth";
import {rows} from "../../../../lib/db";
export const dynamic="force-dynamic";
export default async function Page({params}:{params:Promise<{id:string}>}){await actor();const {id}=await params;if(!/^\d{1,15}$/.test(id))notFound();const [c]=await rows<RowDataPacket>("SELECT a.full_name,a.email,a.phone,a.stage,a.cv_status,j.title,j.brand FROM applications a JOIN jobs j ON j.id=a.job_id WHERE a.id=?",[id]);if(!c)notFound();const history=await rows<RowDataPacket>("SELECT s.from_stage,s.to_stage,s.reason,s.note,s.created_at,r.email FROM stage_events s JOIN recruiters r ON r.id=s.recruiter_id WHERE application_id=? ORDER BY s.id DESC",[id]);return <main><Link href="/recruitment">← Pipeline</Link><section className="real-form"><h1>{c.full_name}</h1><p>{c.title} · {c.brand}</p><p>{c.email} · {c.phone}</p><p>Status: {c.stage}</p><p>CV: {c.cv_status}</p>{["AVAILABLE","CLEAN"].includes(c.cv_status)&&<CVPreview id={id}/>}{c.cv_status==="AVAILABLE"&&<p>File belum dipindai malware. Buka hanya dengan PDF reader yang diperbarui.</p>}<h2>Riwayat seleksi</h2>{history.map((h,i)=><article key={i} className="candidate"><strong>{h.from_stage} → {h.to_stage}</strong><small>{h.created_at} UTC · {h.email}</small><p>{h.reason}</p><p>{h.note}</p></article>)}</section></main>}
