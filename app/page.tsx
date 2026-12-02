import Image from "next/image";
import {PublicCareerNav,PublicCareerFooter} from "./public-career-shell";
import Link from "next/link";
import {enabled} from "../lib/db";
export const dynamic="force-dynamic";
const brands=["Jojo Juice","JLY Dessert","Guulak","Anna Saltbread"];
const steps=[["Buat profil","Satu akun untuk seluruh brand."],["Pilih lowongan","Temukan posisi yang sesuai dengan minatmu."],["Kirim lamaran","Lengkapi profil dan unggah CV."],["Pantau proses","Ikuti perkembangan seleksi dari portal kandidat."]];
export default function Page(){
 const live=enabled()&&process.env.VERCEL_ENV!=="preview";
 return <div className="landing minimal-careers glass-careers"><PublicCareerNav live={live}/>
 <main className="landing-main"><section className="landing-inner photo-hero building-hero"><Image className="building-hero-image" src="/images/gedung.png" alt="Visual gedung JOJO Group" fill priority sizes="100vw" quality={75}/><div className="photo-hero-copy"><h1>Temukan kesempatan <span>kariermu.</span></h1><p>Mulai perjalanan karier bersama JOJO Group. Temukan peran yang sesuai dan berkembang bersama kami.</p>{live?<div className="landing-hero-actions"><Link className="landing-cta" href="/career">Jelajahi lowongan</Link><Link className="landing-outline" href="/register">Buat akun pelamar</Link></div>:<p className="landing-notice">Workspace sedang disiapkan. Registrasi dan lamaran belum dibuka.</p>}</div></section>
 <section className="landing-inner minimal-brands" id="brands"><p className="section-kicker">Brand dalam JOJO Group</p><div>{brands.map(name=><span key={name}>{name}</span>)}</div></section>
 <section className="landing-inner minimal-process" id="process"><div className="landing-section-heading"><div><h2>Karier <span className="brand-accent">dimulai</span> dari sini.</h2></div></div><div className="minimal-steps">{steps.map(([title,desc],i)=><article key={title}><span className="step-no">0{i+1}</span><h3>{title}</h3><p>{desc}</p></article>)}</div></section>
 {live&&<section className="landing-inner minimal-bottom"><div><h2>Siap untuk <span className="brand-accent">langkah berikutnya?</span></h2><p>Jelajahi kesempatan di seluruh brand JOJO Group.</p></div><Link className="landing-cta" href="/register">Daftar sekarang</Link></section>}</main>
 <PublicCareerFooter live={live}/></div>
}
