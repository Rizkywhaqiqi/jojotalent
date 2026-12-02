import {mkdir,copyFile} from "node:fs/promises";
await mkdir("public/pdf-assets",{recursive:true});
await copyFile("node_modules/pdfjs-dist/build/pdf.worker.min.mjs","public/pdf-assets/pdf.worker.min.mjs");
