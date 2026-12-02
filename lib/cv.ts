import "server-only";
import {S3Client,PutObjectCommand,DeleteObjectCommand} from "@aws-sdk/client-s3";
let client:S3Client|undefined;
function storage(){if(process.env.R2_BUCKET_NAME!=="jojotalent-private")throw new Error("Recruitment storage isolation required");for(const k of ["R2_ACCOUNT_ID","R2_ACCESS_KEY_ID","R2_SECRET_ACCESS_KEY","R2_BUCKET_NAME"])if(!process.env[k])throw new Error("Private CV storage not configured");return client??=new S3Client({maxAttempts:2,region:"auto",endpoint:"https://"+process.env.R2_ACCOUNT_ID+".r2.cloudflarestorage.com",credentials:{accessKeyId:process.env.R2_ACCESS_KEY_ID!,secretAccessKey:process.env.R2_SECRET_ACCESS_KEY!}})}
export async function quarantine(key:string,body:Uint8Array){await storage().send(new PutObjectCommand({Bucket:process.env.R2_BUCKET_NAME!,Key:key,Body:body,ContentType:"application/octet-stream"}))}
export async function remove(key:string){await storage().send(new DeleteObjectCommand({Bucket:process.env.R2_BUCKET_NAME!,Key:key}))}
