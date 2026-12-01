import Link from "next/link";
import {gate} from "../../lib/auth";
import {rows} from "../../lib/db";
import type {RowDataPacket} from "mysql2/promise";
export const dynamic="force-dynamic";
export default async function Page(){gate();const jobs=await rows<RowDataPacket>("SELECT id,title,brand,location,employment,description FROM jobs WHERE status='PUBLISHED' ORDER BY id DESC LIMIT 100");return <main><h1>Career at JOJO Group</h1><p>Temukan kesempatan berkembang bersama kami.</p>{jobs.map(j=><article className="candidate" key={j.id}><h2>{j.title}</h2><p>{j.brand} · {j.location} · {j.employment}</p><p>{j.description}</p><Link href={"/career/"+j.id}>Lamar posisi ini</Link></article>)}{!jobs.length&&<p>Belum ada lowongan tersedia.</p>}</main>}
