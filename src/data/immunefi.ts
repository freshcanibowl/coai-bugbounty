/* Immunefi Bug Report Template + severity classification v2.2 (from bug-report-template skill references) */

export type ImmunefiSeverity = "critical" | "high" | "medium" | "low" | "none";

export const IMMUNEFI_SEVERITY_LABEL: Record<ImmunefiSeverity, string> = {
  critical: "5. Critical",
  high: "4. High",
  medium: "3. Medium",
  low: "2. Low",
  none: "1. None",
};

/* 简化速查(web apps);web3 目标应查阅完整表 */
export const SEVERITY_QUICK_GUIDE: Record<ImmunefiSeverity, string> = {
  critical: "Direct loss of funds · full account takeover · RCE · sensitive PII at scale",
  high: "Partial fund-loss paths · privileged access to other users' data · auth bypass",
  medium: "Meaningful but constrained impact (limited IDOR, CSRF with real effect)",
  low: "Minor info disclosure · low-value bugs with limited blast radius",
  none: "Best practices / no demonstrated impact (auto-closed on bounty programs)",
};

/* target category → 对应 Immunefi 完整表 */
export type SeverityCategory = "web3-network" | "web3-contract" | "web-app";

export const SEVERITY_CATEGORY_LABEL: Record<SeverityCategory, string> = {
  "web3-network": "Blockchain / Network (Level 1 表)",
  "web3-contract": "Smart Contract (Level 2 表)",
  "web-app": "Websites and Applications (Level 3 表)",
};

/* 完整 Immunefi v2.2 表(按资产类别) — 用于 Composer 内的 severity 助手 */
export const IMMUNEFI_TABLES: Record<SeverityCategory, { level: ImmunefiSeverity; items: string }[]> = {
  "web3-network": [
    { level: "critical", items: "Total network shutdown; permanent chain split requiring hard fork; direct loss of funds; permanent freezing of funds; RPC API crash" },
    { level: "high", items: "Unintended chain split (network partition); transient consensus failures" },
    { level: "medium", items: "High compute consumption by validator nodes; attacks against thin clients; DoS of >30% validator/miner nodes without shutdown" },
    { level: "low", items: "DoS of >10% but <30% of nodes without shutdown; underpriced tx fees relative to computation" },
    { level: "none", items: "Best practices" },
  ],
  "web3-contract": [
    { level: "critical", items: "Governance manipulation; direct theft of user funds/NFTs; permanent freezing of funds/NFTs; MEV; unauthorized minting; manipulable RNG abuse; protocol insolvency" },
    { level: "high", items: "Theft of unclaimed yield/royalties; permanent freezing of unclaimed yield; temporary freezing of funds/NFTs" },
    { level: "medium", items: "Contract unable to operate (lack of token funds); block stuffing for profit; griefing; theft of gas; unbounded gas consumption" },
    { level: "low", items: "Contract fails to deliver promised returns but doesn't lose value" },
    { level: "none", items: "Best practices" },
  ],
  "web-app": [
    { level: "critical", items: "RCE; retrieve sensitive server files (/etc/shadow, DB passwords, blockchain keys); taking down the app; state-modifying actions on behalf of other users without interaction; direct theft of user funds; malicious interactions with connected wallet" },
    { level: "high", items: "Persistent HTML injection without JS; changing sensitive details of other users (email/password) with ≤1 click; disclosing confidential user info; subdomain takeover (no wallet)" },
    { level: "medium", items: "Changing non-sensitive details of other users (≤1 click); reflected HTML injection; open redirects" },
    { level: "low", items: "Changes requiring significant user interaction; broken outgoing link takeover; temporary login lockout; cookie bombing" },
    { level: "none", items: "SPF/DMARC misconfig; missing headers without impact; scanner reports without impact; UI/UX recommendations" },
  ],
};

/* 验证结论(finding-validation skill 的 4 类 verdict) */
export const VALIDATION_VERDICTS = ["CONFIRMED", "PARTIALLY CONFIRMED", "NOT REPRODUCIBLE", "FALSE POSITIVE"] as const;
export type ValidationVerdict = (typeof VALIDATION_VERDICTS)[number];

/* 6 项预提交检查清单(bug-report-template skill) */
export const PRE_SUBMISSION_CHECKS: { id: string; label: string; hint: string }[] = [
  { id: "repro", label: "Reproducibility", hint: "复现步骤精确到 triager 第一次尝试即成功" },
  { id: "impact", label: "Impact justifies severity", hint: "Impact 与所选严重度匹配(参考对应类别表)" },
  { id: "scope", label: "In-scope only", hint: "只引用程序 scope 清单内资产" },
  { id: "minimal", label: "Minimal PoC", hint: "PoC 最小化、非破坏性、无真实用户数据" },
  { id: "stable", label: "No rotting references", hint: "无易过期的内部文件路径/代号,以组件描述" },
  { id: "policy", label: "Program rules respected", hint: "对照程序规则(如 PoC 需最小复现 / 禁止 DoS)" },
];

/* 生成 Immunefi 结构 Markdown */
export function buildImmunefiReport(input: {
  title: string;
  severity: ImmunefiSeverity;
  category: SeverityCategory;
  summary: string;
  detail: string;
  impact: string;
  steps: string;
  evidence: string;
  verdict: ValidationVerdict | "";
  mitigation: string;
  notes: string;
  programName: string;
  scopes: string[];
  authorizationProof: string;
  checksPassed: { id: string; label: string }[];
}): string {
  const t = IMMUNEFI_SEVERITY_LABEL[input.severity];
  const cat = SEVERITY_CATEGORY_LABEL[input.category];
  const checks =
    input.checksPassed.length === PRE_SUBMISSION_CHECKS.length
      ? `- [x] Pre-submission checklist: all ${PRE_SUBMISSION_CHECKS.length} checks passed`
      : `- [ ] Pre-submission checklist: ${input.checksPassed.length}/${PRE_SUBMISSION_CHECKS.length} passed (${input.checksPassed.map((c) => c.label).join(", ") || "none"})`;
  return [
    `# ${t.split(". ")[1]} ${input.title || "[Vulnerability Type] in [Target]"}`,
    ``,
    `> Format: Immunefi Bug Report Template · Severity source: Immunefi v2.2 (${cat}) · Campaign data: CoAi Agent.ops`,
    ``,
    `**Program**: ${input.programName || "—"}`,
    `**Authorization**: ${input.authorizationProof || "—"}`,
    `**In-scope**: ${input.scopes.join(", ") || "—"}`,
    `**Validation verdict**: ${input.verdict || "[UNKNOWN — run finding-validation]"}`,
    ``,
    `## Summary`,
    input.summary || "[One or two sentences: what the vulnerability is, where it lives, worst-case impact.]",
    ``,
    `## Vulnerability Detail`,
    input.detail || "[Technical root cause — why the bug exists.]",
    ``,
    `## Impact`,
    input.impact || "[Concrete attacker outcome, justified against the severity table. No unverified chains — put those under Notes.]",
    ``,
    `## Proof of Concept`,
    input.steps || "[Numbered, exact reproduction steps. Preconditions first, then requests/payloads, then observed vs expected.]",
    ``,
    input.evidence ? `**Evidence**: ${input.evidence}` : ``,
    input.evidence ? `` : ``,
    `## Mitigation`,
    input.mitigation || "[Recommended fix.]",
    ``,
    `## Notes`,
    input.notes || "[Out-of-scope observations, escalation ideas, related findings. Only place speculation belongs.]",
    ``,
    `---`,
    checks,
  ]
    .filter((l) => l !== ``)
    .join("\n");
}
