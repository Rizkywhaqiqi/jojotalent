import test from "node:test";
import assert from "node:assert/strict";
import {PDFDocument} from "pdf-lib";
import {validatePDF} from "../lib/pdf-validation.mjs";
test("valid PDF accepted, corrupt and non-PDF rejected",async()=>{const doc=await PDFDocument.create();doc.addPage();assert.equal(await validatePDF(await doc.save()),true);assert.equal(await validatePDF(new TextEncoder().encode("%PDF-1.7 fake")),false);assert.equal(await validatePDF(new Uint8Array(1572865)),false);assert.equal(await validatePDF(new TextEncoder().encode("not a pdf")),false)});
