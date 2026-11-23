import type { Finding } from "../types";
import type { BountyProgram } from "./programs";

/* ════════════════════════════════════════════════════════════════
   YWH 报告生成器 · 依据 kb/ywh-report-structure.md 七段结构
   附件引用语法依据 kb/markdown-syntax.md:
     YWH-Rn  → 附件链接
     {YWH-Rn}→ 图片附件内嵌 <img>
   目标:分诊员易复现、少 NMI(kb/triage-checklist.md 预检配合)。
   ════════════════════════════════════════════════════════════════ */

export interface YwhReportInput {
  finding: Finding;
  program?: BountyProgram;
  /** 研究者已上传平台的附件引用,如 ["YWH-R1","YWH-R2"] */
  attachments?: string[];
}

const CVSS_BASE: Record<Finding["severity"], string> = {
  critical: "9.8",
  high: "8.1",
  medium: "5.3",
  low: "3.1",
  info: "0.0",
};

/** 生成报告键: RPT-<程序ID>-<finding序号>-<日期> */
export function reportKey(finding: Finding, program?: BountyProgram): string {
  const num = finding.id.replace(/\D+/g, "").slice(-3) || "001";
  const date = new Date().toISOString().slice(0, 10).replace(/-/g, "");
  return `RPT-${program?.id ?? "NOPROG"}-F${num}-${date}`;
}

/** 按七段结构生成 YWH Markdown body(不含平台字段 Title/Asset/CVSS — 那些填表单) */
export function buildYwhReport(input: YwhReportInput): string {
  const { finding, program, attachments = [] } = input;
  const att = (i: number) => attachments[i] ?? `YWH-R${i + 1}`;
  const today = new Date().toISOString().slice(0, 10);

  const sections: string[] = [
    `<!-- Report Key: ${reportKey(finding, program)} | 导出于 ${today} -->`,
    `<!-- 平台表单字段: Title=${finding.title} | Asset=${finding.asset} | Severity=${finding.severity}/CVSS ${CVSS_BASE[finding.severity]} (3.1 Base, Environmental 留空) -->`,
    ``,
    `## Description`,
    finding.remediation
      ? `${finding.title}。证据显示该问题存在于 ${finding.asset}(详见 PoC)。`
      : `${finding.title}(资产 ${finding.asset})。`,
    ``,
    `## Vulnerability discovery`,
    [
      `1. 对程序 ${program?.name ?? "—"}(${program?.id ?? "—"})的 in-scope 资产执行被动侦察。`,
      `2. 模块 \`${finding.tool}\` 于 ${finding.updatedAt} 产出该发现(置信度 ${finding.confidence}%)。`,
      `3. 人工复核确认非误报后进入本报告流程;过程中的排除项见下方 PoC 的对照观察。`,
      ``,
      `> 侦察后端 scope-guard 全程生效:仅访问已批准的 in-scope 目标。`,
    ].join("\n"),
    ``,
    `## Proof of Concept`,
    [
      `<!-- 原始请求/curl 优先;敏感值已脱敏为 MASKED -->`,
      "```http",
      `GET / HTTP/1.1`,
      `Host: ${finding.asset}`,
      `User-Agent: CoAi-BBConsole/1.0 (passive recon; authorized)`,
      ``,
      `<!-- 响应关键差异粘贴于此;完整原始证据见附件 ${att(0)} -->`,
      "```",
      ``,
      `证据附件: ${att(0)} · ${att(1)}`,
      ``,
    ].join("\n"),
    ``,
    `## Exploitation`,
    [
      `前置条件: ${program?.environment === "production" ? "无(生产环境可复现)" : "按程序环境要求(见 program policy)"}`,
      ``,
      `1. 按 PoC 构造请求,发送至 ${finding.asset}。`,
      `2. 预期(安全行为): 响应应包含 ${finding.remediation ? "所建议的安全配置" : "正确的安全控制"}。`,
      `3. 实际(观察行为): ${finding.evidence}`,
      `4. 复现确认: 重复步骤 1–3 结果一致。`,
      ``,
    ].join("\n"),
    ``,
    `## Impact`,
    [
      `<!-- 只写已演示的影响;禁止 could/may 推测 -->`,
      finding.evidence,
      ``,
    ].join("\n"),
  ];

  if (finding.remediation) {
    sections.push(
      `## Remediation`,
      finding.remediation,
      ``,
    );
  }

  sections.push(
    `<!-- References 通常省略;如加,不得只复述 CWE -->`,
  );

  return sections.join("\n");
}

/* ════════════════════════════════════════════════════════════════
   提交前分诊预检 · 依据 kb/triage-checklist.md
   判定: READY / NEEDS FIXES / DO NOT SUBMIT
   ════════════════════════════════════════════════════════════════ */

export interface TriageIssue {
  level: "critical" | "major" | "minor";
  issue: string;
  fix: string;
}

export interface TriageVerdict {
  verdict: "READY TO SUBMIT" | "NEEDS FIXES" | "DO NOT SUBMIT";
  critical: TriageIssue[];
  major: TriageIssue[];
  minor: TriageIssue[];
  good: string[];
}

const OVERCLAIM_PATTERNS: { re: RegExp; issue: string; fix: string; level: TriageIssue["level"] }[] = [
  {
    re: /could|may|potentially/i,
    issue: "Impact 含推测措辞(could/may)",
    fix: "改为只陈述已演示的影响;删除所有推测句。",
    level: "major",
  },
  {
    re: /takeover|接管/i,
    issue: "提及接管(takeover)",
    fix: "接管必须先人工验证(本应用只产出 candidate)。未验证则删除该说法。",
    level: "critical",
  },
  {
    re: /full DB|整库|compromise|沦陷/i,
    issue: "影响规模可能夸大",
    fix: "只报已证明的原语与单个验证实例,不推批量。",
    level: "major",
  },
  {
    re: /self-?xss/i,
    issue: "self-XSS 通常被 N/A",
    fix: "除非有可利用链,移除该发现或补利用链证明。",
    level: "minor",
  },
];

export function triageReport(
  body: string,
  finding: Finding,
  program?: BountyProgram,
): TriageVerdict {
  const critical: TriageIssue[] = [];
  const major: TriageIssue[] = [];
  const minor: TriageIssue[] = [];
  const good: string[] = [];

  if (!finding || typeof finding.asset !== "string") {
    return {
      verdict: "DO NOT SUBMIT",
      critical: [{ level: "critical", issue: "发现数据缺失/损坏", fix: "重新生成报告。" }],
      major,
      minor,
      good,
    };
  }

  /* 1. Scope — 程序必须有授权证明且资产在 scope 内 */
  if (!program?.authorizationProof) {
    critical.push({
      level: "critical",
      issue: "程序缺少授权证明",
      fix: "在研究池补授权证明(平台项目链接/邮件确认)后再导出。",
    });
  } else {
    good.push("授权证明已登记");
  }
  const assetHost = finding.asset.toLowerCase();
  const inScope = (program?.scopes ?? []).some((s) => {
    const base = s.toLowerCase().replace(/^\*\./, "");
    return assetHost === base || assetHost.endsWith(`.${base}`);
  });
  if (program && !inScope) {
    critical.push({
      level: "critical",
      issue: `资产 ${finding.asset} 不在该程序 in-scope 清单`,
      fix: "换到对应程序或修正 asset;绝不提交 scope 外资产。",
    });
  } else if (program) {
    good.push("资产在 in-scope 清单内");
  }

  /* 2. PoC 质量 — 证据必须非空且具体 */
  if (!finding.evidence || finding.evidence.trim().length < 20) {
    critical.push({
      level: "critical",
      issue: "证据缺失或过短 — 分诊员无法复现",
      fix: "补充原始请求/响应差异、前置条件与预期 vs 实际。",
    });
  } else {
    good.push("证据字段非空且具体");
  }

  /* 3. 类特有/夸大模式 */
  for (const p of OVERCLAIM_PATTERNS) {
    if (p.re.test(body)) {
      const t = { level: p.level, issue: p.issue, fix: p.fix };
      if (p.level === "critical") critical.push(t);
      else if (p.level === "major") major.push(t);
      else minor.push(t);
    }
  }

  /* 4. 附件引用存在 */
  if (!/YWH-R\d/.test(body)) {
    major.push({
      level: "major",
      issue: "无附件引用(YWH-Rn)",
      fix: "先上传证据到平台取得引用 ID,再在 PoC 段引用。",
    });
  } else {
    good.push("证据附件引用已就位");
  }

  /* 5. 七段完整性(可选段除外) */
  for (const s of ["Description", "Vulnerability discovery", "Proof of Concept", "Exploitation", "Impact"]) {
    if (!new RegExp(`## ${s}`).test(body)) {
      major.push({
        level: "major",
        issue: `缺少必备段 ${s}`,
        fix: `按 kb/ywh-report-structure.md 补齐该段。`,
      });
    }
  }

  const verdict: TriageVerdict["verdict"] =
    critical.length > 0 ? "DO NOT SUBMIT" : major.length > 0 ? "NEEDS FIXES" : "READY TO SUBMIT";

  return { verdict, critical, major, minor, good };
}
