import "server-only";
import {S3Client,PutObjectCommand,DeleteObjectCommand,GetObjectCommand} from "@aws-sdk/client-s3";
let client:S3Client|undefined;
function storage(){if(process.env.R2_BUCKET_NAME!=="jojotalent-private")throw new Error("Recruitment storage isolation required");for(const k of ["R2_ACCOUNT_ID","R2_ACCESS_KEY_ID","R2_SECRET_ACCESS_KEY","R2_BUCKET_NAME"])if(!process.env[k])throw new Error("Private CV storage not configured");return client??=new S3Client({maxAttempts:2,region:"auto",endpoint:"https://"+process.env.R2_ACCOUNT_ID+".r2.cloudflarestorage.com",credentials:{accessKeyId:process.env.R2_ACCESS_KEY_ID!,secretAccessKey:process.env.R2_SECRET_ACCESS_KEY!}})}
function validKey(key:string){if(!/^(?:quarantine|cv)\/[a-f0-9-]{36}\.pdf$/.test(key))throw Error("Invalid CV object key")}
export async function storeCV(key:string,body:Uint8Array){validKey(key);await storage().send(new PutObjectCommand({Bucket:process.env.R2_BUCKET_NAME!,Key:key,Body:body,ContentType:"application/octet-stream"}),{abortSignal:AbortSignal.timeout(8000)})}
export async function remove(key:string){validKey(key);await storage().send(new DeleteObjectCommand({Bucket:process.env.R2_BUCKET_NAME!,Key:key}),{abortSignal:AbortSignal.timeout(8000)})}

export async function readAvailableCV(key:string){validKey(key);const result=await storage().send(new GetObjectCommand({Bucket:process.env.R2_BUCKET_NAME!,Key:key}),{abortSignal:AbortSignal.timeout(8000)});if(!result.Body||!result.ContentLength||result.ContentLength>1572864||result.ContentLength<5)throw Error("Invalid CV size");const bytes=await result.Body.transformToByteArray();if(bytes.length!==result.ContentLength||new TextDecoder().decode(bytes.slice(0,5))!=="%PDF-")throw Error("Invalid CV");return bytes;}
