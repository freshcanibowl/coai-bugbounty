// Render test: mount the deployed bundle in jsdom and verify the React tree renders.
import fs from "node:fs";
import { execSync } from "node:child_process";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const { JSDOM } = require("jsdom");

// fetch deployed assets
const site = await (await fetch("https://coai-bugbounty.vercel.app/", { cache: "no-store" })).text();
const js = site.match(/assets\/(index-[\w-]+\.js)/)[1];
const bundle = await (await fetch(`https://coai-bugbounty.vercel.app/assets/${js}`)).text();
const css = site.match(/assets\/(index-[\w-]+\.css)/)[1];

const dom = new JSDOM(`<!doctype html><html><body><div id="root"></div></body></html>`, {
  url: "https://coai-bugbounty.vercel.app/",
  runScripts: "outside-only",
  pretendToBeVisual: true,
  resources: undefined,
});

const { window } = dom;
// shims React/ReactDOM need
window.matchMedia = window.matchMedia || (() => ({ matches: false, addListener() {}, addEventListener() {} }));
window.scrollTo = () => {};
window.IntersectionObserver = class { observe() {} unobserve() {} disconnect() {} };
window.ResizeObserver = class { observe() {} unobserve() {} disconnect() {} };
window.fetch = () => Promise.resolve(new window.Response("{}", { status: 200 }));
// element.scrollTo shim (React refs call scrollTo on scrollable elements)
window.HTMLElement.prototype.scrollTo = function () {};
window.Element.prototype.scrollTo = function () {};

const errors = [];
window.addEventListener("error", (e) => errors.push(String(e.message)));

try {
  const vmScript = new (require("node:vm").Script)(bundle, { filename: `/${js}` });
  vmScript.runInContext(dom.getInternalVMContext(), { timeout: 20000 });
} catch (e) {
  errors.push("bundle exec: " + (e.message || "").slice(0, 300));
}

await new Promise((r) => setTimeout(r, 3000));

const rootHTML = window.document.getElementById("root")?.innerHTML?.length ?? 0;
const text = (window.document.body?.innerText || "").replace(/\s+/g, " ").slice(0, 300);

console.log(JSON.stringify({
  bundleExecErrors: errors.length ? errors : "none",
  rootHTMLLength: rootHTML,
  bodyTextPreview: text,
}, null, 1));
