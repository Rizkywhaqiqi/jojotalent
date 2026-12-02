"use client";
import {wib} from "../../lib/presentation";
import CVPreview from "./cv-preview";
import {useEffect,useRef,useState} from "react";
import Link from "next/link";
import {loadReview,saveReview} from "./review-actions";
import {criteria} from "../../lib/review";
import type {ReviewDetail} from "../../lib/review";
import {stages,terminal} from "../../lib/pipeline";
import type {Stage} from "../../lib/pipeline";
type Props={id:string;onClose:()=>void;onMove:(stage:Stage)=>void;onReject:()=>void;pending:boolean};
const tabs=["Profil","CV","Penilaian","Riwayat"] as const;
export default function ReviewDrawer({id,onClose,onMove,onReject,pending}:Props){
 const dialog=useRef<HTMLDialogElement>(null);const [detail,setDetail]=useState<ReviewDetail|null>(null),[loading,setLoading]=useState(true),[tab,setTab]=useState<typeof tabs[number]>("Profil"),[scores,setScores]=useState<number[]>([0,0,0,0,0]),[note,setNote]=useState(""),[saving,setSaving]=useState(false),[message,setMessage]=useState("");
 const busy=useRef(false);
 useEffect(()=>{const el=dialog.current;el?.showModal();return()=>{el?.close()}},[]);
 useEffect(()=>{let active=true;loadReview(id).then(d=>{if(active){setDetail(d);if(!d)setMessage("Kandidat tidak tersedia.")}}).catch(()=>{if(active)setMessage("Review gagal dimuat.")}).finally(()=>{if(active)setLoading(false)});return()=>{active=false}},[id]);
 async function submit(){if(!detail||busy.current||scores.some(s=>s<1))return;busy.current=true;setSaving(true);setMessage("");try{const r=await saveReview({id,stage:detail.stage,scores,note});setMessage(r.message);if(r.ok){setDetail(await loadReview(id));setScores([0,0,0,0,0]);setNote("")}}catch{setMessage("Penilaian belum dapat dikonfirmasi. Buka ulang review.")}finally{busy.current=false;setSaving(false)}}
 return <dialog ref={dialog} className="review-drawer" aria-label="Candidate Review" onCancel={e=>{e.preventDefault();if(!saving&&!pending)onClose()}}><header className="review-header"><div><small>CANDIDATE REVIEW</small><h2>{detail?.name??"Review kandidat"}</h2><p>{detail?detail.role+" · "+detail.brand:"JT-"+id}</p></div><button disabled={saving||pending} onClick={onClose} aria-label="Tutup review">×</button></header>
 {loading?<p role="status">Memuat profil kandidat...</p>:detail?<><div className="review-stage">{detail.stage}</div><nav className="review-tabs" aria-label="Bagian review">{tabs.map(t=><button key={t} aria-pressed={tab===t} onClick={()=>{setTab(t);setMessage("")}}>{t}</button>)}</nav><div className="review-body">
 {tab==="Profil"&&<dl className="review-profile">{[["Nama",detail.name],["Email",detail.email],["Telepon",detail.phone],["Posisi",detail.role],["Brand",detail.brand],["Tanggal lamaran",wib(detail.createdAt)]].map(([label,value])=><div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl>}
 {tab==="CV"&&<section><h3>Curriculum Vitae</h3><p>Status dokumen: {detail.cvStatus}</p>{["AVAILABLE","CLEAN"].includes(detail.cvStatus)?<CVPreview id={id}/>:<p>CV tidak tersedia.</p>}</section>}
 {tab==="Penilaian"&&<section><h3>Evaluasi recruiter</h3>{!terminal(detail.stage)&&<form className="review-score" onSubmit={e=>{e.preventDefault();void submit()}}>{criteria.map((c,i)=><label key={c}>{c}<select required value={scores[i]} disabled={saving} onChange={e=>setScores(old=>old.map((s,j)=>i===j?Number(e.target.value):s))}><option value={0}>Belum dinilai</option>{[1,2,3,4,5].map(n=><option key={n} value={n}>{n}/5</option>)}</select></label>)}<strong>Skor: {scores.every(s=>s>0)?scores.reduce((a,b)=>a+b,0)*4+"/100":"Belum lengkap"}</strong><label>Catatan<textarea rows={4} maxLength={1000} disabled={saving} value={note} onChange={e=>setNote(e.target.value)}/></label><button className="primary" disabled={saving||scores.some(s=>s===0)}>Simpan penilaian</button></form>}<h3>Penilaian sebelumnya</h3>{detail.reviews.map(r=><article className="candidate" key={r.id}><strong>{r.stage} · {r.scores.reduce((a,b)=>a+b,0)*4}/100</strong><small>{wib(r.at)} · {r.recruiter}</small><p>{r.note}</p></article>)}{!detail.reviews.length&&<p>Belum ada penilaian.</p>}</section>}
 {tab==="Riwayat"&&<section className="history">{detail.history.map((h,i)=><article key={i} className="candidate"><strong>{h.from} → {h.to}</strong><small>{wib(h.at)} · {h.recruiter}</small>{h.reason&&<p>{h.reason}</p>}{h.note&&<p>{h.note}</p>}</article>)}<p>Applied · {wib(detail.createdAt)}</p></section>}
 </div><p role="status">{message}</p><footer className="review-footer"><Link href={"/recruitment/candidates/"+id}>Buka halaman detail</Link>{!terminal(detail.stage)&&<div className="card-actions"><button disabled={saving||pending} className="primary" onClick={()=>onMove(stages[stages.indexOf(detail.stage)+1])}>Lanjut ke {stages[stages.indexOf(detail.stage)+1]}</button><button disabled={saving||pending} className="reject-button" onClick={onReject}>Tolak kandidat</button></div>}</footer></>:<p role="alert">{message}</p>}</dialog>
}
