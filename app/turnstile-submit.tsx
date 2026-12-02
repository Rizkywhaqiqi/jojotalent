"use client";
import Script from "next/script";
import {useEffect,useRef,useState} from "react";
import {useFormStatus} from "react-dom";
type Widget={render:(element:HTMLElement,options:Record<string,unknown>)=>string;remove:(id:string)=>void;reset:(id:string)=>void};
export default function TurnstileSubmit({site,action,label}:{site?:string;action:string;label:string}){
 const holder=useRef<HTMLDivElement>(null);const widget=useRef<string|null>(null);const api=useRef<Widget|null>(null);
 const [loaded,setLoaded]=useState(false),[token,setToken]=useState(""),[status,setStatus]=useState("Memuat verifikasi keamanan…");
 const {pending}=useFormStatus();const wasPending=useRef(false);
 useEffect(()=>{if(!site||!loaded||!holder.current)return;const t=(window as Window&{turnstile?:Widget}).turnstile;if(!t){queueMicrotask(()=>setStatus("Verifikasi tidak tersedia. Muat ulang halaman."));return}api.current=t;try{widget.current=t.render(holder.current,{sitekey:site,action,appearance:"always","response-field":false,callback:(value:string)=>{setToken(value);setStatus("Verifikasi berhasil.")},"expired-callback":()=>{setToken("");setStatus("Verifikasi kedaluwarsa. Ulangi verifikasi.")},"error-callback":()=>{setToken("");setStatus("Verifikasi gagal. Periksa koneksi dan muat ulang halaman.")}})}catch{queueMicrotask(()=>setStatus("Widget gagal dimuat. Muat ulang halaman."))}return()=>{if(widget.current!==null){t.remove(widget.current);widget.current=null}}},[site,action,loaded]);
 useEffect(()=>{if(wasPending.current&&!pending){queueMicrotask(()=>{setToken("");setStatus("Verifikasi ulang diperlukan.");if(widget.current!==null)api.current?.reset(widget.current)})}wasPending.current=pending},[pending]);
 return <>{site?<><Script id="talent-turnstile" src="https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit" strategy="afterInteractive" onReady={()=>setLoaded(true)} onError={()=>setStatus("Script verifikasi gagal dimuat. Periksa pemblokir konten.")}/><div ref={holder}/><input type="hidden" name="cf-turnstile-response" value={token}/><p role="status">{status}</p><button type="button" onClick={()=>{setToken("");if(widget.current!==null){api.current?.reset(widget.current);setStatus("Memuat ulang verifikasi…")}else window.location.reload()}}>Ulangi verifikasi</button></>:<p role="alert">Verifikasi keamanan belum dikonfigurasi.</p>}<button className="primary" disabled={!token||pending||!site}>{pending?"Memproses…":label}</button></>
}
