// Privacy audit: scan full git history for secrets and personal info.
import { execSync } from "node:child_process";

const git = "C:/Program Files/Git/cmd/git.exe";
const files = execSync(`"${git}" ls-files`).toString().trim().split("\n");
console.log("tracked files:", files.length);

const hist = execSync(`"${git}" log --oneline --all -- devpost/learner-profile.md`)
  .toString()
  .trim();
console.log("learner-profile in history commits:", hist ? hist.split("\n").length : 0);

const all = execSync(`"${git}" log -p --all`, { maxBuffer: 64 * 1024 * 1024 }).toString();
console.log("history size:", (all.length / 1024).toFixed(0), "KB");

const secrets = ["AKIA", "sk-", "ghp_", "xoxb-", "BEGIN PRIVATE KEY", "api_key", "client_secret"];
for (const s of secrets) {
  const re = new RegExp(s, "gi");
  const n = (all.match(re) || []).length;
  if (n > 0) console.log("SECRET-PATTERN:", s, "x" + n);
}

const personal = ["Corwin", "corwin", "Asus\\", "D:\\Corwin", "Huawei2"];
for (const s of personal) {
  const escaped = s.replace(/[\\]/g, "\\\\");
  const re = new RegExp(escaped, "gi");
  const n = (all.match(re) || []).length;
  if (n > 0) console.log("PERSONAL-INFO:", JSON.stringify(s), "x" + n);
}

// env files should never be tracked
const envFiles = files.filter((f) => /^\.env/.test(f));
if (envFiles.length) console.log("ENV FILES TRACKED:", envFiles.join(", "));

console.log("audit done");
