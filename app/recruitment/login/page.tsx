import TurnstileSubmit from "../../turnstile-submit";
import AuthGlassShell from "../../auth-glass-shell";
import PasswordField from "../../password-field";
import {gate} from "../../../lib/auth";
import {login} from "../actions";
export const dynamic="force-dynamic";
export default async function Page({searchParams}:{searchParams:Promise<{error?:string}>}){gate();const q=await searchParams;const site=process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY;return <AuthGlassShell hr><p className="section-kicker">AKSES INTERNAL HR</p><h1>Masuk recruiter</h1><p className="auth-description">Gunakan akun HR yang terdaftar.</p>{q.error&&<p role="alert" className="auth-alert">{q.error==="verification"?"Verifikasi keamanan gagal. Ulangi verifikasi sebelum masuk.":q.error==="service"?"Layanan autentikasi belum dapat diakses. Coba kembali.":"Login gagal atau percobaan dibatasi."}</p>}<form className="auth-form" action={login}><label className="auth-field">Email<input type="email" name="email" autoComplete="username" required maxLength={254} placeholder="Email recruiter"/></label><PasswordField/><TurnstileSubmit site={site} action="recruiter_login" label="Masuk HR"/></form></AuthGlassShell>}
