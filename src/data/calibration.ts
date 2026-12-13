/* 校准预设:源自真实已支付 Immunefi 报告(reports.immunefi.com + sayan011/writeups-list)
   每条预设把一份真实报告的写法蒸馏成可复用模板:标题风格、Impact 表述、PoC 结构。
   用途:用户写作前先加载同类预设,校准「合格报告」的口吻与密度。 */

import type { ImmunefiSeverity, SeverityCategory, ValidationVerdict } from "./immunefi";

export interface CalibrationPreset {
  id: string;
  name: string;
  source: string; // 真实报告出处
  bounty: string;
  severity: ImmunefiSeverity;
  category: SeverityCategory;
  titlePattern: string; // 标题风格示例
  summary: string;
  detail: string;
  impact: string;
  steps: string;
  mitigation: string;
  notes: string;
  verdict: ValidationVerdict;
  lesson: string; // 这条报告为什么被收/付 —— 校准要点
}

export const CALIBRATION_PRESETS: CalibrationPreset[] = [
  {
    id: "P1",
    name: "逻辑错误 → 资金损失 (Wormhole 型)",
    source: "Immunefi bugfix review — Wormhole Uninitialized Proxy($10M)",
    bounty: "$10,000,000 · Critical",
    severity: "critical",
    category: "web3-contract",
    titlePattern: "Uninitialized {Contract} proxy allows takeover of {upgradeable implementation}",
    summary:
      "The {Contract} implementation is initialized by anyone before the legitimate proxy initializer runs, letting an attacker take over the contract and drain {asset}.",
    detail:
      "The proxy delegates to an implementation whose initializer is public and unguarded. Deployment window between proxy creation and initialization can be front-run on-chain.",
    impact:
      "Direct theft of all funds held by the contract. Per Immunefi v2.2 Level 2: direct theft of user funds = Critical. Attacker cost is a single transaction; no preconditions beyond deployment timing.",
    steps: [
      "1. Preconditions: contract deployed but initializer not yet called (observe via block explorer).",
      "2. Send initialize() with attacker-controlled parameters (raw transaction; include tx hash).",
      "3. Observed: ownership/roles transferred to attacker; expected: initializer restricted to deployer.",
    ].join("\n"),
    mitigation:
      "Initialize atomically in the same transaction as deployment (constructor pattern), or guard initializer with a deployment-locked flag.",
    notes: "Root cause is deployment sequence, not a code bug in itself — severity still Critical due to fund impact.",
    verdict: "CONFIRMED",
    lesson: "Immunefi 为部署窗口类逻辑错误支付了史上最高赏金:Impact(资金全损)而非代码复杂度决定 Critical。",
  },
  {
    id: "P2",
    name: "无限铸币 (Alchemix FLUX 型)",
    source: "reports.immunefi.com — Alchemix Audit Competition #30534 系列",
    bounty: "竞赛 Critical 系列",
    severity: "critical",
    category: "web3-contract",
    titlePattern: "Unauthorized minting of unlimited {token} in {function}",
    summary:
      "{function} mints {token} without checking the caller's claimable amount, allowing unlimited minting.",
    detail:
      "The mint path skips the accounting invariant (claimable = accrued - already claimed). No access control on the external entry point.",
    impact:
      "Unauthorized minting of tokens → per Immunefi v2.2 Level 2 = Critical. Dilutes/insolvent the protocol; downstream AMM sell-off converts to direct fund loss.",
    steps: [
      "1. Preconditions: any address; test wallet with 0 balance.",
      "2. Call {function}(amount = max) repeatedly (2 txs are enough to demonstrate unbounded).",
      "3. Observed: balance grows unbounded; expected: revert on exceeding claimable.",
    ].join("\n"),
    mitigation: "Enforce claimable-amount check + cap per call; add invariant test mint ≤ accrued.",
    notes: "Include balanceOf evidence before/after each tx.",
    verdict: "CONFIRMED",
    lesson: "审计竞赛中 Critical 最常见的形态:会计不变量缺失。两笔交易即可证明 unbounded,无需完整利用。",
  },
  {
    id: "P3",
    name: "永久冻结未申领收益 (Alchemix ALCX 型)",
    source: "reports.immunefi.com — #30699 [SC - High] Permanent freezing of unclaimed yield",
    bounty: "High 级典型",
    severity: "high",
    category: "web3-contract",
    titlePattern: "Permanent freezing of unclaimed {token} when {state transition}",
    summary:
      "Merging tokens discards the claimable reward mapping, permanently freezing users' unclaimed {token}.",
    detail:
      "The merge path zeroes rewardDebt but never transfers accrued rewards; subsequent claims compute from the reset baseline.",
    impact:
      "Permanent freezing of unclaimed yield → Immunefi v2.2 Level 2 = High (unclaimed yield freeze, not principal). Note the severity boundary: principal freeze would be Critical.",
    steps: [
      "1. Preconditions: two test accounts with accrued but unclaimed rewards.",
      "2. Account A merges tokens (tx hash + logs).",
      "3. Account A calls claim(): 0 rewards returned; expected: accrued amount.",
    ].join("\n"),
    mitigation: "Harvest accrued rewards as part of merge, or carry the mapping across the state transition.",
    notes: "Boundary case: if same flaw can freeze principal (not just yield), re-class as Critical with evidence.",
    verdict: "CONFIRMED",
    lesson: "精确区分 principal vs unclaimed yield 的损失是 Critical/High 的分界;报告里写清哪个受损。",
  },
  {
    id: "P4",
    name: "Web RCE (FND-2031 型 · CoAi 内置)",
    source: "CoAi Agent.ops 漏洞队列 FND-2031(commons-collections5 反序列化)",
    bounty: "CoAi BB-2026-0717",
    severity: "critical",
    category: "web-app",
    titlePattern: "Java deserialization RCE in {SSO endpoint}",
    summary:
      "The session endpoint deserializes a user-controlled cookie via ObjectInputStream without a type filter, giving unauthenticated RCE through the commons-collections5 gadget chain.",
    detail:
      "/api/sso/session reads the session cookie, base64-decodes and deserializes it before authentication. JEP 290 filter absent; commons-collections on classpath.",
    impact:
      "Execute arbitrary system commands on the SSO host → Immunefi v2.2 Level 3 = Critical. SSO issues tokens for downstream services, so impact extends to full identity-layer takeover.",
    steps: [
      "1. Preconditions: none (unauthenticated); test session only.",
      "2. Generate minimal CC5 payload writing a marker to response header (no reverse shell).",
      "3. curl with session=<base64 payload>; Observed: marker echo; expected: 400 reject.",
    ].join("\n"),
    mitigation: "Replace Java serialization with opaque server-side session IDs; if unavoidable, strict JEP 290 allow-list + remove commons-collections.",
    notes: "One-shot controlled verification per approval gate (APR-145); 97% scanner confidence was input, not evidence.",
    verdict: "CONFIRMED",
    lesson: "扫描器置信度(97%)是验证输入而非结论;单次受控 PoC 才是 Impact 证据。",
  },
  {
    id: "P5",
    name: "非 Reproducible 降级处理",
    source: "Intigriti Hackademy — How to write a good report",
    bounty: "写作规范",
    severity: "medium",
    category: "web-app",
    titlePattern: "[{asset}] - {vuln type} - {endpoint}",
    summary:
      "Report states the observed anomaly and evidence trail, but PoC no longer reproduces against the current deployment.",
    detail: "Describe the exact request/response captured at observation time, timestamps, and deployment state.",
    impact: "State only the observed impact at capture time; mark current reproducibility as NOT REPRODUCIBLE rather than claiming stale impact.",
    steps: [
      "1. Preconditions at capture time (state which deployment version).",
      "2. Original request + captured response (screenshots / HAR).",
      "3. Re-test now: expected outcome vs current outcome; document the delta.",
    ].join("\n"),
    mitigation: "N/A pending reproducibility — propose triager co-debug session.",
    notes: "Attach video/screenshots as evidence in case the bug is transient (Intigriti guidance).",
    verdict: "NOT REPRODUCIBLE",
    lesson: "无法复现 ≠ 不存在:如实标注,交由 triager 决定;夸大或删改证据会伤信誉。",
  },
];
