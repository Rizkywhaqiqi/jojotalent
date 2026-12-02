import {gate} from "../../../lib/auth";
import {login} from "../actions";
export const dynamic="force-dynamic";
export default async function Page({searchParams}:{searchParams:Promise<{error?:string}>}){gate();const q=await searchParams;return <main className="real-form"><h1>JOJO Talent</h1><p>Masuk sebagai recruiter</p>{q.error&&<p role="alert">Login gagal atau percobaan dibatasi.</p>}<form action={login}><label>Email<input type="email" name="email" autoComplete="username" required maxLength={254}/></label><label>Password<input name="password" type="password" autoComplete="current-password" required maxLength={72}/></label><button className="primary">Masuk</button></form></main>}
