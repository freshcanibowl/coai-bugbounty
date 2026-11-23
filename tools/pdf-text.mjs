// Extract text from FlateDecode PDF streams (no deps). Usage: node tools/pdf-text.mjs <file.pdf> [maxChars]
import fs from "node:fs";
import zlib from "node:zlib";

const [file, maxArg] = process.argv.slice(2);
const max = parseInt(maxArg || "6000", 10);
const buf = fs.readFileSync(file);
const raw = buf.toString("latin1");
const re = /stream\r?\n([\s\S]*?)endstream/g;
const texts = [];
let m;
while ((m = re.exec(raw))) {
  try {
    const inflated = zlib.inflateSync(Buffer.from(m[1], "latin1")).toString("latin1");
    const tj = /\(((?:[^()\\]|\\.)*)\)\s*Tj/g;
    let t;
    while ((t = tj.exec(inflated))) texts.push(t[1]);
    const tjArr = /\[((?:[^\]\\]|\\.)*)\]\s*TJ/g;
    while ((t = tjArr.exec(inflated))) {
      const parts = [];
      const inner = /\(((?:[^()\\]|\\.)*)\)/g;
      let p;
      while ((p = inner.exec(t[1]))) parts.push(p[1]);
      texts.push(parts.join(""));
    }
  } catch {
    /* not a flate stream */
  }
}
const out = texts
  .join(" ")
  .replace(/\\([()])/g, "$1")
  .replace(/\s+/g, " ");
console.log(out.slice(0, max));
