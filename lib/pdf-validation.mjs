import {fileTypeFromBuffer} from "file-type";
import {PDFDocument} from "pdf-lib";
export async function validatePDF(bytes){
 if(!(bytes instanceof Uint8Array)||bytes.length<5||bytes.length>1572864)return false;
 try{const kind=await fileTypeFromBuffer(bytes);if(kind?.mime!=="application/pdf")return false;
 const doc=await PDFDocument.load(bytes,{ignoreEncryption:false,throwOnInvalidObject:true,updateMetadata:false});
 return !doc.isEncrypted&&doc.getPageCount()>0&&doc.getPageCount()<=100;
 }catch{return false}
}
