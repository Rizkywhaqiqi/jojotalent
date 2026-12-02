import {allowed,validRejection} from "./pipeline";
import type {Stage} from "./pipeline";
export function transitionIssue(from:Stage,to:Stage,completed:boolean,accepted:boolean,reason?:string,note?:string):string|null{
 if(!allowed(from,to))return "Perpindahan tahap tidak valid.";
 if(to==="Rejected")return validRejection(reason,note)?null:"Alasan penolakan wajib.";
 if(from==="Interview"&&!completed)return "Selesaikan interview terlebih dahulu.";
 if(to==="Hired"&&!accepted)return "Penawaran harus diterima sebelum Hired.";
 return null;
}
export function offerTransition(from:string,to:string){return (from==="Draft"&&to==="Sent")||(from==="Sent"&&["Accepted","Declined","Expired"].includes(to))}
