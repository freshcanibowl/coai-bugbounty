// Extract text runs from a PDF (no deps; handles Tj/TJ operators, latin1 raw).
// Usage: node tools/pdf-extract.mjs <file.pdf> [maxChars]
import fs from "node:fs";

const [file, maxArg] = process.argv.slice(2);
const max = parseInt(maxArg || "4000", 10);
const raw = fs.readFileSync(file).toString("latin1");
const chunks = [];
const re = /\(((?:[^()\\]|\\.)*)\)\s*T[jJ]/g;
let m;
while ((m = re.exec(raw)) && chunks.join("").length < max) {
  chunks.push(m[1].replace(/\\([()])/g, "$1"));
}
console.log(chunks.join(" ").replace(/\s+/g, " ").slice(0, max));
