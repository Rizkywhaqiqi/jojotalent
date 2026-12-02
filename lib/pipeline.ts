export const stages=["Applied","Screening","Interview","Offering","Hired","Rejected"] as const;
export type Stage=typeof stages[number];
export const rejectionReasons=["Tidak memenuhi kualifikasi","Hasil interview tidak sesuai","Tidak hadir interview","Ekspektasi gaji tidak sesuai","Posisi sudah terisi","Lainnya"] as const;
export function terminal(stage:Stage){return stage==="Hired"||stage==="Rejected"}
export function allowed(from:Stage,to:Stage){return !terminal(from)&&(to==="Rejected"||stages.indexOf(to)===stages.indexOf(from)+1)}
export function validRejection(reason?:string,note?:string){return !!reason&&rejectionReasons.some(r=>r===reason)&&(reason!=="Lainnya"||!!note?.trim())}
