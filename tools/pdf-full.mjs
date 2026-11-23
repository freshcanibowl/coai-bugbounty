// Extract full text from a PDF via pdf-parse v2 API. Usage: node tools/pdf-full.mjs <file.pdf> [maxChars]
import fs from "node:fs";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const { PDFParse } = require("pdf-parse");

const [file, maxArg] = process.argv.slice(2);
const max = parseInt(maxArg || "8000", 10);
const buf = new Uint8Array(fs.readFileSync(file));
const parser = new PDFParse({ data: buf });
const result = await parser.getText();
console.log(`pages: ${result.total ?? result.pages?.length ?? "?"}`);
console.log((result.text ?? "").replace(/\s+/g, " ").slice(0, max));
await parser.destroy();
