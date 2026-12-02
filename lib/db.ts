import "server-only";
import mysql, {type Pool, type RowDataPacket, type ResultSetHeader} from "mysql2/promise";
let pool: Pool|undefined;
export function enabled(){return process.env.TALENT_ENABLED==="true"}
export function db(){
 if(!enabled() || process.env.VERCEL_ENV==="preview") throw new Error("Recruitment database unavailable");
 if(process.env.DB_NAME!=="jojo_recruitment" || process.env.DB_USER!=="jojotalent_app") throw new Error("Recruitment database isolation required");
 for(const key of ["DB_HOST","DB_USER","DB_PASSWORD","DB_SSL_CA"]) if(!process.env[key]) throw new Error("Missing database configuration");
 return pool??=mysql.createPool({host:process.env.DB_HOST,port:Number(process.env.DB_PORT||3306),user:process.env.DB_USER,password:process.env.DB_PASSWORD,database:process.env.DB_NAME,ssl:{ca:process.env.DB_SSL_CA,rejectUnauthorized:true,verifyIdentity:true},connectTimeout:10000,connectionLimit:5,maxIdle:2,queueLimit:20,idleTimeout:60000,timezone:"Z",dateStrings:true});
}
export async function rows<T extends RowDataPacket>(sql:string,args:(string|number|null)[]=[]){const [r]=await db().execute<T[]>(sql,args);return r}
export async function write(sql:string,args:(string|number|null)[]=[]){const [r]=await db().execute<ResultSetHeader>(sql,args);return r}
