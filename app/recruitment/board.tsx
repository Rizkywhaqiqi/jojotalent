"use client";
import {Columns3,List,RefreshCw,ArrowRight,FileCheck2} from "lucide-react";
import {useRef,useState} from "react";
import type {DragEvent} from "react";
import Link from "next/link";
import {useRouter} from "next/navigation";
import {moveCandidate} from "./actions";
import ReviewDrawer from "./review-drawer";
import {stages,terminal,allowed,rejectionReasons,validRejection} from "../../lib/pipeline";
import type {Stage} from "../../lib/pipeline";
type Candidate={id:string;name:string;role:string;brand:string;stage:Stage;cvStatus:string;rejectedFrom:string|null};
type Column={stage:Stage;total:number;next:string|null;candidates:Candidate[]};
const colors=["#64748b","#2563eb","#b45309","#7c3aed","#15803d","#b91c1c"];
const mime="application/x-jojo-candidate";
export default function RecruitmentBoard({columns,filterQuery=""}:{columns:Column[];filterQuery?:string}){
 const router=useRouter();const [view,setView]=useState<"board"|"list">("board");
 const [drag,setDrag]=useState<string|null>(null),[over,setOver]=useState<Stage|null>(null),[selected,setSelected]=useState<Candidate|null>(null),[reason,setReason]=useState(""),[note,setNote]=useState(""),[pending,setPending]=useState(false),[message,setMessage]=useState(""),[error,setError]=useState(false);
 const [review,setReview]=useState<Candidate|null>(null);
 const busy=useRef(false),dialog=useRef<HTMLDialogElement>(null);
 const data=columns.flatMap(c=>c.candidates);
 function openReject(c:Candidate){if(busy.current||terminal(c.stage))return;setSelected(c);setReason("");setNote("");dialog.current?.showModal()}
 function closeReject(){if(busy.current)return;dialog.current?.close();setSelected(null)}
 async function save(c:Candidate,to:Stage,why="",details=""){
  if(busy.current||!allowed(c.stage,to)||(to==="Rejected"&&!validRejection(why,details)))return;
  busy.current=true;setPending(true);setMessage("");setError(false);
  const form=new FormData();form.set("id",c.id);form.set("from",c.stage);form.set("to",to);form.set("reason",why);form.set("note",details);
  try{const result=await moveCandidate(form);setMessage(result.message);setError(!result.ok);if(result.ok){dialog.current?.close();setSelected(null)}router.refresh()}
  catch{setError(true);setMessage("Status belum dapat dikonfirmasi. Muat ulang data sebelum mencoba kembali.");router.refresh()}
  finally{busy.current=false;setPending(false)}
 }
 function drop(e:DragEvent<HTMLElement>,to:Stage){e.preventDefault();const id=e.dataTransfer.getData(mime);const c=data.find(x=>x.id===id);setDrag(null);setOver(null);if(!c||!allowed(c.stage,to)||busy.current)return;if(to==="Rejected")openReject(c);else void save(c,to)}
 const count=(stage:Stage)=>columns.find(c=>c.stage===stage)?.total??0;
 return <><section className="metrics" aria-label="Ringkasan">{[["Total pelamar",columns.reduce((n,c)=>n+c.total,0)],["Dalam seleksi",count("Screening")+count("Interview")],["Offering",count("Offering")],["Diterima",count("Hired")],["Ditolak",count("Rejected")]].map(([label,n])=><article key={label}><small>{label}</small><strong>{n}</strong></article>)}</section>
 <section className="workspace" aria-busy={pending}><div className="toolbar"><div><h2>Kandidat</h2><small>Geser kartu ke tahap berikutnya atau Rejected.</small></div><div className="view-controls"><button type="button" aria-pressed={view==="board"} onClick={()=>setView("board")}><Columns3 size={16}/> Kanban</button><button type="button" aria-pressed={view==="list"} onClick={()=>setView("list")}><List size={16}/> Tabel</button><button disabled={pending} onClick={()=>router.refresh()}><RefreshCw size={16}/> Muat ulang</button></div></div>
 <p className="board-help">Gunakan tombol Lanjut atau Tolak pada layar sentuh dan keyboard. Hired dan Rejected adalah status akhir.</p>
 <p className={error?"board-message":"board-success"} role="status">{pending?"Menyimpan perubahan...":message}</p>
 {view==="list"?<div className="table-wrap"><table><thead><tr><th>Kandidat</th><th>Posisi</th><th>Brand</th><th>Tahap</th><th>CV</th><th>Aksi</th></tr></thead><tbody>{data.map(c=><tr key={c.id}><td><strong>{c.name}</strong><small>JT-{c.id}</small></td><td>{c.role}</td><td>{c.brand}</td><td><span className="status-chip">{c.stage}</span></td><td>{["AVAILABLE","CLEAN"].includes(c.cvStatus)?"Tersedia":"Tidak tersedia"}</td><td><button onClick={()=>setReview(c)} disabled={pending}>Review <ArrowRight size={14}/></button></td></tr>)}</tbody></table>{!data.length&&<p className="empty">Tidak ada kandidat yang cocok.</p>}<div className="table-paging">{columns.filter(c=>c.next).map(c=><Link key={c.stage} href={"/recruitment?stage="+c.stage+"&cursor="+c.next+(filterQuery?"&"+filterQuery:"")}>Lebih lama: {c.stage}</Link>)}</div></div>:<div className="board">{columns.map((col,i)=><section key={col.stage} className={`lane ${col.stage==="Rejected"?"lane-rejected":""} ${over===col.stage?"lane-over":""}`} onDragOver={e=>{const c=data.find(x=>x.id===drag);if(!busy.current&&c&&allowed(c.stage,col.stage)){e.preventDefault();e.dataTransfer.dropEffect="move";setOver(col.stage)}}} onDragLeave={e=>{if(!(e.relatedTarget instanceof Node)||!e.currentTarget.contains(e.relatedTarget))setOver(null)}} onDrop={e=>drop(e,col.stage)}>
 <div className="lane-title"><i style={{background:colors[i]}}/><h3>{col.stage}</h3><span>{col.total}</span></div>
 {col.candidates.map(c=><article key={c.id} className={`candidate ${drag===c.id?"dragging":""}`} draggable={!pending&&!terminal(c.stage)} onDragStart={e=>{if(busy.current||terminal(c.stage)){e.preventDefault();return}e.dataTransfer.setData(mime,c.id);e.dataTransfer.effectAllowed="move";setDrag(c.id)}} onDragEnd={()=>{setDrag(null);setOver(null)}}>
 <small>JT-{c.id}</small><strong>{c.name}</strong><span>{c.role}</span><span className="tag">{c.brand}</span><small><FileCheck2 size={13}/> CV: {["AVAILABLE","CLEAN"].includes(c.cvStatus)?"Tersedia":"Tidak tersedia"}</small>{c.stage==="Rejected"&&c.rejectedFrom&&<span className="reject-info">Ditolak pada {c.rejectedFrom}</span>}
 <button className="review-open" disabled={pending} onClick={()=>setReview(c)}>Review kandidat →</button>
 {!terminal(c.stage)&&<div className="card-actions"><button disabled={pending} className="primary" onClick={()=>void save(c,stages[i+1])}>Lanjut {stages[i+1]}</button><button disabled={pending} className="reject-button" onClick={()=>openReject(c)}>Tolak kandidat</button></div>}</article>)}
 {!col.candidates.length&&<p className="empty">Belum ada kandidat</p>}{col.next&&<Link href={"/recruitment?stage="+col.stage+"&cursor="+col.next+(filterQuery?"&"+filterQuery:"")}>Kandidat lebih lama</Link>}</section>)}</div>}</section>
 <dialog ref={dialog} className="reject-dialog" onCancel={e=>{if(busy.current)e.preventDefault();else setSelected(null)}}><div className="detail-head"><h2>Tolak kandidat</h2><button disabled={pending} aria-label="Tutup" onClick={closeReject}>×</button></div>{selected&&<><p>{selected.name} · {selected.role}</p><p>Tahap terakhir: {selected.stage}</p><form className="reject-form" onSubmit={e=>{e.preventDefault();void save(selected,"Rejected",reason,note.trim())}}><label>Alasan penolakan<select required disabled={pending} value={reason} onChange={e=>setReason(e.target.value)}><option value="">Pilih alasan</option>{rejectionReasons.map(r=><option key={r}>{r}</option>)}</select></label><label>Catatan recruiter<textarea disabled={pending} maxLength={500} required={reason==="Lainnya"} value={note} onChange={e=>setNote(e.target.value)} rows={3}/></label>{error&&<p className="board-message" role="alert">{message}</p>}<button className="primary" disabled={pending||!validRejection(reason,note)}>{pending?"Menyimpan...":"Konfirmasi penolakan"}</button><button type="button" disabled={pending} onClick={closeReject}>Batal</button></form></>}</dialog>{review&&<ReviewDrawer key={review.id} id={review.id} pending={pending} onClose={()=>setReview(null)} onMove={stage=>{const c=data.find(x=>x.id===review.id);setReview(null);if(c)void save(c,stage)}} onReject={()=>{const c=data.find(x=>x.id===review.id);setReview(null);if(c)openReject(c)}}/>}</>
}
