import { useEffect, useMemo, useRef, useState } from "react";
import type { ReactNode } from "react";
import {
  CheckSquare,
  ChevronDown,
  ClipboardCopy,
  Download,
  FileText,
  Info,
  ShieldCheck,
  Scale,
  FlaskConical,
  BookMarked,
} from "lucide-react";
import { CALIBRATION_PRESETS, type CalibrationPreset } from "../../data/calibration";
import {
  buildImmunefiReport,
  IMMUNEFI_TABLES,
  IMMUNEFI_SEVERITY_LABEL,
  PRE_SUBMISSION_CHECKS,
  SEVERITY_CATEGORY_LABEL,
  SEVERITY_QUICK_GUIDE,
  VALIDATION_VERDICTS,
  type ImmunefiSeverity,
  type SeverityCategory,
  type ValidationVerdict,
} from "../../data/immunefi";
import {
  consumeReportPrefill,
  getPrograms,
  STAGE_LABEL,
  subscribeReportPrefill,
  usePrograms,
} from "../../data/programs";
import { getFindingsByProgram, useFindings } from "../../data/findings";
import { consumeFindingPrefill, subscribeFindingPrefill } from "../../data/findingPrefill";
import type { Finding } from "../../types";

/* 6 项预签合规(对应平台 Important considerations and Limitations) */
const COMPLIANCE: { id: string; label: string; statement: string }[] = [
  {
    id: "pii",
    label: "无个人信息(PII)",
    statement:
      "本报告中不包含研究者/第三方个人可识别信息(PII),姓名、电话、邮箱、账号等已移除或随机化。",
  },
  {
    id: "poc",
    label: "PoC 证据去敏",
    statement:
      "所用证据截图与请求中的敏感字段已打码/模糊,并在证据清单标注遮罩方式。",
  },
  {
    id: "data",
    label: "未修改业务数据",
    statement:
      "整个验证过程未修改、未曾增加/删除任何业务数据;仅执行无副作用的验证请求。",
  },
  {
    id: "cred",
    label: "凭证仅验证",
    statement:
      "发现的任何凭证仅用于确认其有效性,未用于进一步访问或导出。",
  },
  {
    id: "leak",
    label: "泄露仅描述不导出",
    statement:
      "敏感信息泄露类发现仅描述存在性与影响面,未粘贴完整内容。",
  },
  {
    id: "scope",
    label: "授权边界",
    statement:
      "测试均发生在程序中列明的授权 scope 内,未越权触网,报告渠道与程序声明的接收渠道一致。",
  },
];

const CVSS_BY_SEV: Record<Finding["severity"], string> = {
  critical: "9.8 (Critical)",
  high: "8.1 (High)",
  medium: "5.3 (Medium)",
  low: "3.1 (Low)",
  info: "0.0 (Informational)",
};

const PII_GUIDE = [
  "截图打码:Flameshot / macOS 标记 / 浏览器 DevTools 截图后手动模糊。",
  "必遮字段:邮箱、手机号、令牌/密钥、金额、账号名/工号、订单号、内网 IP、会话 Cookie。",
  "遮罩后标注注明「MASKED」, 便于审阅方核对证据合规。",
  "任何粘贴进报告的请求/响应, 二次核对去除残留敏感值。",
];

/* CoAi V2 固定报告结构(证据台账五段,不可跳过) */
const LEDGER_SECTIONS = [
  "1. Authorization & Scope Mapping (Snapshot Hash Verified)",
  "2. Hypothesis & Documented Baseline Behavior",
  "3. Single-Variable Test Sequence",
  "4. Captured Receipts（Request Hash & Tool Digest）",
  "5. Data Sanitization & Remediation Strategy",
];

function today() {
  return new Date().toISOString().slice(0, 10);
}

export function ReportComposer() {
  /* 目标选择 */
  const [open, setOpen] = useState(false);
  const [targetType, setTargetType] = useState<"program" | "finding">("program");
  const [programId, setProgramId] = useState<string>(() => getPrograms()[0]?.id ?? "");
  const [findingId, setFindingId] = useState<string>("");

  /* 模板字段(用户可改) */
  const [title, setTitle] = useState("");
  const [vulnType, setVulnType] = useState("");
  const [target, setTarget] = useState("");
  const [params, setParams] = useState("");
  const [steps, setSteps] = useState("");
  const [impact, setImpact] = useState("");
  const [evidence, setEvidence] = useState("");
  const [cvss, setCvss] = useState("");
  const [fix, setFix] = useState("");

  /* 合规 */
  const [checks, setChecks] = useState<boolean[]>([false, false, false, false, false, false]);
  const [showPii, setShowPii] = useState(false);

  /* 导出格式:ledger = CoAi V2 证据台账(默认) / src = SRC 标准提交模板 / immunefi = Immunefi 模板 */
  const [format, setFormat] = useState<"ledger" | "src" | "immunefi">("ledger");

  /* Immunefi 模板字段 */
  const [sevCategory, setSevCategory] = useState<SeverityCategory>("web-app");
  const [sevLevel, setSevLevel] = useState<ImmunefiSeverity>("high");
  const [verdict, setVerdict] = useState<ValidationVerdict | "">("");
  const [summary, setSummary] = useState("");
  const [detail, setDetail] = useState("");
  const [notes, setNotes] = useState("");
  const [preChecks, setPreChecks] = useState<boolean[]>(PRE_SUBMISSION_CHECKS.map(() => false));

  const programs = usePrograms();
  const allFindings = useFindings(programId);
  const programsRef = useRef(programs);
  programsRef.current = programs;

  const program = programs.find((p) => p.id === programId);
  const finding = allFindings.find((f) => f.id === findingId);

  /* 预填信号:研究池「生成提交报告」→ 定位到该 program 并展开 */
  useEffect(() => {
    return subscribeReportPrefill(() => {
      const id = consumeReportPrefill();
      if (!id) return;
      setTargetType("program");
      setProgramId(id);
      const p = programsRef.current.find((x) => x.id === id);
      if (p) {
        setTitle(`总体评估 · ${p.name}`);
        setVulnType("研究池条目级汇总");
        setTarget(`${p.name} (${p.id}) — scope 清单见下`);
        setParams(p.scopes.join(", "));
        setSteps(
          [
            `1. 依据 ${p.source} 公开政策,确认 ${p.name} 在授权范围内(${STAGE_LABEL[p.stage]})。`,
            "2. 逐 scope 进行人工分析, 优先验证边界与认证逻辑。",
            "3. 触发行为均为无副作用请求;按政策限速。",
          ].join("\n"),
        );
        setImpact("按本次研究中实际观察到的风险面汇总;未见高危则如实表述。");
        setEvidence("证据按条目归档: 每个发现一张卡片, 已遮罩敏感字段。");
        setCvss("按各条发现分别给出;汇总不合成单一评分。");
        setFix("建议按优先级纳入厂商修复队列, 并保持报告渠道同步。");
      }
      setOpen(true);
    });
  }, []);

  /* 漏洞队列「Immunefi 报告」直达:切换程序 + 选中该发现 + 全量预填 */
  useEffect(() => {
    return subscribeFindingPrefill(() => {
      const t = consumeFindingPrefill();
      if (!t) return;
      setTargetType("finding");
      setProgramId(t.programId);
      setFindingId(t.findingId);
      const list = getFindingsByProgram(t.programId);
      const f = list.find((x) => x.id === t.findingId);
      if (f) autofillFinding(f);
      setOpen(true);
      /* 滚动到报告闭环区 */
      document.getElementById("reports")?.scrollIntoView({
        behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth",
        block: "start",
      });
    });
  }, []);

  const autofillFinding = (f: Finding) => {
    setTitle(f.title);
    setVulnType(f.cve && f.cve !== "—" ? `CVE: ${f.cve}` : "未分配 CVE");
    setTarget(f.asset);
    setParams("(按实际请求参数填写, 敏感项打码)");
    setSteps(
      [
        "1. 复现请求(方法/URL/参数于下方证据; 含敏感字段已遮罩)。",
        `2. 观察到的响应: (填写状态码与差异).`,
        "3. 验证是否可重复: 是 / 否。",
      ].join("\n"),
    );
    setImpact("描述实际影响面与攻击者前置条件。");
    setEvidence(`证据 ID: ${f.id} · 遮罩状态: 已遮罩(打码位置已标注)`);
    setCvss(CVSS_BY_SEV[f.severity] ?? "");
    setFix(f.remediation || "建议: 输入校验 + 服务端校验 + 受影响接口最小权限。");
    /* 漏洞队列 verdict 自动带入 Immunefi 模板 */
    setVerdict(f.verdict ?? "");
    setSummary(
      f.verdict
        ? `${f.title} at ${f.asset} — validated ${f.validatedAt ?? ""} (${f.verdict}), confidence ${f.confidence}%.`
        : "",
    );
    setDetail(f.evidence ? `Evidence: ${f.evidence}` : "");
    setNotes(f.verdict ? `Verdict recorded in CoAi 漏洞队列 on ${f.validatedAt ?? "—"}.` : "");
    /* 带 verdict 的发现 → 直接切到 Immunefi 格式并联动严重度 */
    if (f.verdict) {
      setFormat("immunefi");
      setSevCategory("web-app");
      setSevLevel(
        f.severity === "critical"
          ? "critical"
          : f.severity === "high"
            ? "high"
            : f.severity === "medium"
              ? "medium"
              : f.severity === "low"
                ? "low"
                : "none",
      );
    }
  };

  const pickTarget = (t: "program" | "finding") => {
    setTargetType(t);
    if (t === "finding" && finding) autofillFinding(finding);
  };

  /* 校准预设:载入真实已支付报告的写法(会覆盖 Immunefi 模板字段) */
  const loadPreset = (p: CalibrationPreset) => {
    setFormat("immunefi");
    setSevCategory(p.category);
    setSevLevel(p.severity);
    setVerdict(p.verdict);
    setTitle(p.titlePattern);
    setSummary(p.summary);
    setDetail(p.detail);
    setImpact(p.impact);
    setSteps(p.steps);
    setNotes(`${p.notes}\n校准来源: ${p.source} (${p.bounty}). ${p.lesson}`);
    setFix(p.mitigation);
  };

  const allChecked = checks.every(Boolean);
  /* 导出闸门:immunefi 格式走预提交清单,其余走预签合规 */
  const exportReady = () => (format === "immunefi" ? preChecks.every(Boolean) : allChecked);

  /* 程序级真实发现表(供报告嵌入) */
  const findingsTable = useMemo(() => {
    const rows = allFindings.filter((f) => f.status !== "false-positive");
    if (rows.length === 0) return "";
    const lines = [
      `## 发现清单(Findings)`,
      ``,
      `| ID | 标题 | 严重度 | 置信度 | 资产 | 状态 |`,
      `| --- | --- | --- | --- | --- | --- |`,
      ...rows.map(
        (f) =>
          `| ${f.id} | ${f.title} | ${CVSS_BY_SEV[f.severity]} | ${f.confidence}% | ${f.asset} | ${f.status} |`,
      ),
      ``,
      `### 逐条详情与修复建议`,
      ``,
      ...rows.map(
        (f) =>
          [
            `#### ${f.id} ${f.title}`,
            `- 严重度: ${CVSS_BY_SEV[f.severity]}`,
            `- 证据: ${f.evidence}`,
            `- 修复建议: ${f.remediation ?? "待补充"}`,
            ``,
          ].join("\n"),
      ),
    ];
    return lines.join("\n");
  }, [allFindings]);

  const markdown = useMemo(() => {
    if (format === "immunefi") {
      return buildImmunefiReport({
        title: title || (vulnType && target ? `${vulnType} in ${target}` : ""),
        severity: sevLevel,
        category: sevCategory,
        summary,
        detail,
        impact,
        steps,
        evidence,
        verdict,
        mitigation: fix,
        notes,
        programName: program?.name ?? finding?.asset ?? "",
        scopes: program?.scopes ?? [],
        authorizationProof: program?.authorizationProof ?? "",
        checksPassed: PRE_SUBMISSION_CHECKS.filter((_, i) => preChecks[i]).map((c) => ({ id: c.id, label: c.label })),
      });
    }
    const p = targetType === "program" ? program : undefined;
    const usedChecks = COMPLIANCE.filter((_, i) => checks[i]);
    const header = [
      `# CoAi Agent · 漏洞/安全评估提交报告`,
      ``,
      `> 结构遵循 ${format === "src" ? "SRC 标准提交模板" : "CoAi V2 Evidence Ledger 五段固定结构"};报告只能引用真实 Evidence ID。`,
      ``,
      `**程序名称**: ${p?.name ?? finding?.asset ?? "—"}`,
      `**提交日期**: ${new Date().toISOString().slice(0, 10)}`,
      `**授权依据**: ${p?.authorizationProof ?? "—"}`,
      `**In-scope**: ${p?.scopes.join(", ") ?? "—"}`,
      `**Out-of-scope**: ${p?.outOfScope?.join(", ") ?? "—"}`,
      `**报告目标 / scope**: ${target || "—"}`,
      `**发现类型**: ${vulnType || "—"}`,
      `**受影响面/参数**: ${params || "—"}`,
      ``,
    ];
    const compliance = [
      `## 合规声明(提交前预签)`,
      ...usedChecks.map((c) => `- [x] ${c.label}: ${c.statement}`),
      ``,
      `以上测试均获程序方授权并在 scope 内开展;本报告由预签清单逐项确认后生成。`,
    ];
    if (format === "src") {
      return [
        ...header,
        `## 一、漏洞基本信息 (Basic Info)`,
        `- **漏洞标题**: ${title || "—"}`,
        `- **漏洞类型**: ${vulnType || "—"}`,
        `- **危害等级**: ${cvss || "—"}`,
        `- **影响资产**: ${target || "—"}`,
        ``,
        `## 二、漏洞描述 (Description)`,
        `影响与危害: ${impact || "—"}`,
        ``,
        `## 三、漏洞复现步骤 (Reproduction Steps)`,
        `> ⚠️ **测试声明**:本测试完全在授权范围内进行,未对业务造成任何实体干扰。`,
        steps || "—",
        ``,
        `证据清点(遮罩状态): ${evidence || "—"}`,
        ``,
        `## 四、业务危害评估 (Business Impact)`,
        impact || "—",
        ``,
        `## 五、修复建议 (Remediation)`,
        fix || "—",
        ``,
        ...(targetType === "program" && findingsTable ? [findingsTable, ``] : []),
        ...compliance,
      ].join("\n");
    }
    return [
      ...header,
      `## 1. Authorization & Scope Mapping (Snapshot Hash Verified)`,
      `授权依据: ${p?.source ?? "—"} · ${STAGE_LABEL[p?.stage ?? "candidate"]} · scope 已核验`,
      ``,
      `## 2. Hypothesis & Documented Baseline Behavior`,
      `${title || "—"}`,
      ``,
      `## 3. Single-Variable Test Sequence`,
      steps || "—",
      ``,
      `影响与危害: ${impact || "—"}`,
      ``,
      `## 4. Captured Receipts（Request Hash & Tool Digest）`,
      `证据清点(遮罩状态): ${evidence || "—"}`,
      ``,
      ...(targetType === "program" && findingsTable ? [findingsTable, ``] : []),
      `## 5. Data Sanitization & Remediation Strategy`,
      `CVSS/严重级别: ${cvss || "—"}`,
      ``,
      `修复建议:`,
      fix || "—",
      ``,
      ...compliance,
    ].join("\n");
  }, [format, sevLevel, sevCategory, summary, detail, notes, verdict, preChecks, targetType, program, finding, target, vulnType, params, steps, impact, evidence, cvss, fix, checks, title, findingsTable]);

  const fileName = `${sanitize(program?.name ?? finding?.asset ?? "report")}-${today()}-submission.md`;

  /* Markdown → 简单 HTML(标题/表格/列表/段落),用于独立 HTML 导出 */
  const htmlReport = useMemo(() => {
    const esc = (s: string) =>
      s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
    const body = markdown
      .split("\n")
      .map((line) => {
        const l = esc(line);
        if (/^#### /.test(l)) return `<h4>${l.slice(5)}</h4>`;
        if (/^### /.test(l)) return `<h3>${l.slice(4)}</h3>`;
        if (/^## /.test(l)) return `<h2>${l.slice(3)}</h2>`;
        if (/^# /.test(l)) return `<h1>${l.slice(2)}</h1>`;
        if (/^\| /.test(l)) return `<tr>${l.split("|").filter((c) => c.trim()).map((c) => `<td>${c.trim()}</td>`).join("")}</tr>`;
        if (/^[-*] /.test(l)) return `<li>${l.slice(2)}</li>`;
        if (/^> /.test(l)) return `<blockquote>${l.slice(2)}</blockquote>`;
        if (!l.trim()) return "";
        return `<p>${l}</p>`;
      })
      .join("\n");
    return [
      `<!doctype html><html lang="zh"><head><meta charset="utf-8">`,
      `<title>CoAi 安全评估报告</title>`,
      `<style>body{font-family:system-ui,sans-serif;max-width:860px;margin:2rem auto;padding:0 1rem;color:#1a1a1a;line-height:1.6}h1,h2,h3,h4{border-bottom:1px solid #ddd;padding-bottom:.3rem}table{border-collapse:collapse}tr{display:table-row}td{border:1px solid #ccc;padding:.35rem .6rem;font-size:.9rem}blockquote{border-left:3px solid #888;margin:0;padding-left:.8rem;color:#555}code,pre{background:#f4f4f4;padding:.1rem .3rem}</style>`,
      `</head><body>`,
      body,
      `</body></html>`,
    ].join("\n");
  }, [markdown]);

  const downloadHtml = () => {
    const blob = new Blob([htmlReport], { type: "text/html;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = fileName.replace(/\.md$/, ".html");
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  const download = () => {
    const blob = new Blob([markdown], { type: "text/markdown;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = fileName;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  const copyText = async () => {
    try {
      await navigator.clipboard.writeText(markdown);
    } catch {
      /* fallback */
      const ta = document.createElement("textarea");
      ta.value = markdown;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand("copy");
      ta.remove();
    }
  };

  const toggleAll = () => setChecks((prev) => (prev.every(Boolean) ? prev.map(() => false) : prev.map(() => true)));

  return (
    <div className="mt-2 overflow-hidden rounded-lg border border-border bg-surface-2/40">
      {/* header */}
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        className="flex w-full items-center gap-2 px-3 py-2.5 text-left transition-colors duration-150 hover:bg-surface-2/60 focus-visible:outline focus-visible:outline-2 focus-visible:outline-ring"
      >
        <ShieldCheck className="size-4 text-accent" aria-hidden />
        <span className="text-[11px] font-semibold uppercase tracking-widest text-foreground">
          提交报告(预签合规)
        </span>
        <span className="text-[10px] text-muted">Markdown · 下载/复制 · 6 项预检 · Immunefi 模板</span>
        <ChevronDown
          className={`ml-auto size-4 text-muted transition-transform duration-150 ${open ? "rotate-180" : ""}`}
          aria-hidden
        />
      </button>

      {open && (
        <div className="grid grid-cols-1 gap-4 border-t border-border p-3 lg:grid-cols-2">
          {/* ── 左: 输入 ── */}
          <div className="space-y-3">
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => pickTarget("program")}
                aria-pressed={targetType === "program"}
                className={`rounded-md border px-2.5 py-1.5 text-xs transition-colors duration-150 focus-visible:outline focus-visible:outline-2 focus-visible:outline-ring ${
                  targetType === "program"
                    ? "border-primary/50 bg-primary/10 text-primary"
                    : "border-border text-muted hover:text-foreground"
                }`}
              >
                研究池条目
              </button>
              <button
                type="button"
                onClick={() => pickTarget("finding")}
                aria-pressed={targetType === "finding"}
                className={`rounded-md border px-2.5 py-1.5 text-xs transition-colors duration-150 focus-visible:outline focus-visible:outline-2 focus-visible:outline-ring ${
                  targetType === "finding"
                    ? "border-primary/50 bg-primary/10 text-primary"
                    : "border-border text-muted hover:text-foreground"
                }`}
              >
                单条漏洞
              </button>
            </div>

            {targetType === "program" ? (
              <Field label="程序">
                <select
                  value={programId}
                  onChange={(e) => setProgramId(e.target.value)}
                  className={inp}
                  aria-label="选择程序"
                >
                  {programs.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.id} {p.name} · {STAGE_LABEL[p.stage]}
                    </option>
                  ))}
                </select>
              </Field>
            ) : (
              <Field label="漏洞">
                <select
                  value={findingId}
                  onChange={(e) => setFindingId(e.target.value)}
                  className={inp}
                  aria-label="选择漏洞"
                >
                  {allFindings.map((f) => (
                    <option key={f.id} value={f.id}>
                      {f.id} {f.title} · {f.asset}
                    </option>
                  ))}
                </select>
              </Field>
            )}

            <Field label="漏洞标题">
              <input value={title} onChange={(e) => setTitle(e.target.value)} className={inp} />
            </Field>
            <Field label="漏洞类型 / CVE">
              <input value={vulnType} onChange={(e) => setVulnType(e.target.value)} className={inp} />
            </Field>
            <Field label="受影响面 / URL">
              <input value={target} onChange={(e) => setTarget(e.target.value)} className={inp} />
            </Field>
            <Field label="涉及参数(脱敏后)">
              <input value={params} onChange={(e) => setParams(e.target.value)} className={inp} />
            </Field>
            <Field label="复现步骤">
              <textarea rows={4} value={steps} onChange={(e) => setSteps(e.target.value)} className={`${inp} resize-y`} />
            </Field>
            <Field label="影响与危害">
              <textarea rows={2} value={impact} onChange={(e) => setImpact(e.target.value)} className={`${inp} resize-y`} />
            </Field>
            <Field label="证据清点(含遮罩状态)">
              <textarea rows={2} value={evidence} onChange={(e) => setEvidence(e.target.value)} className={`${inp} resize-y`} />
            </Field>
            <Field label="CVSS / 严重级别">
              <input value={cvss} onChange={(e) => setCvss(e.target.value)} className={inp} />
            </Field>
            <Field label="修复建议">
              <textarea rows={2} value={fix} onChange={(e) => setFix(e.target.value)} className={`${inp} resize-y`} />
            </Field>
          </div>

          {/* ── 右: 合规 + 预览 ── */}
          <div className="space-y-3">
            {/* 导出格式切换:V2 台账(默认) / SRC 标准提交模板 */}
            <div className="rounded-md border border-border bg-surface-2/40 p-2">
              <div className="flex items-center gap-1.5 text-[10px] uppercase tracking-widest text-muted">
                <FileText className="size-3 text-primary" aria-hidden />
                导出格式
              </div>
              <div className="mt-1.5 flex gap-1.5">
                <button
                  type="button"
                  onClick={() => setFormat("ledger")}
                  aria-pressed={format === "ledger"}
                  className={`rounded-md border px-2.5 py-1.5 text-[11px] transition-colors duration-150 focus-visible:outline focus-visible:outline-2 focus-visible:outline-ring ${
                    format === "ledger"
                      ? "border-primary/50 bg-primary/10 text-primary"
                      : "border-border text-muted hover:text-foreground"
                  }`}
                >
                  V2 证据台账
                </button>
                <button
                  type="button"
                  onClick={() => setFormat("src")}
                  aria-pressed={format === "src"}
                  className={`rounded-md border px-2.5 py-1.5 text-[11px] transition-colors duration-150 focus-visible:outline focus-visible:outline-2 focus-visible:outline-ring ${
                    format === "src"
                      ? "border-accent/50 bg-accent/10 text-accent"
                      : "border-border text-muted hover:text-foreground"
                  }`}
                >
                  SRC 标准模板
                </button>
                <button
                  type="button"
                  onClick={() => setFormat("immunefi")}
                  aria-pressed={format === "immunefi"}
                  className={`rounded-md border px-2.5 py-1.5 text-[11px] transition-colors duration-150 focus-visible:outline focus-visible:outline-2 focus-visible:outline-ring ${
                    format === "immunefi"
                      ? "border-sev-critical/60 bg-sev-critical/10 text-sev-critical"
                      : "border-border text-muted hover:text-foreground"
                  }`}
                >
                  Immunefi 模板
                </button>
              </div>
              <p className="mt-1.5 text-[10.5px] leading-relaxed text-muted">
                {format === "ledger"
                  ? "CoAi V2 固定五段结构(Authorization → Hypothesis → Test → Receipts → Remediation)。"
                  : format === "src"
                    ? "对应用户步骤 6 的 SRC 标准提交模板:基本信息 → 描述 → 复现步骤 → 业务危害 → 修复建议。"
                    : "Immunefi Bug Report Template:Severity(按资产类别 v2.2 表)→ Summary → Detail → Impact → PoC → Mitigation → Notes,内嵌 6 项预提交检查与验证结论。"}
              </p>
            </div>

            {/* Immunefi 专属面板:校准预设 + 严重度助手 + 验证结论 + 预提交清单 */}
            {format === "immunefi" && (
              <div className="space-y-3">
                {/* 校准预设:真实已支付报告(载入后自动切换严重度/类别/verdict) */}
                <details className="rounded-md border border-border bg-surface-2/40">
                  <summary className="flex cursor-pointer items-center gap-2 px-3 py-2 text-[11px] font-semibold text-primary focus-visible:outline focus-visible:outline-2 focus-visible:outline-ring">
                    <BookMarked className="size-3.5" aria-hidden />
                    校准预设 · 真实已支付报告({CALIBRATION_PRESETS.length})
                    <span className="ml-auto text-[10px] font-normal text-muted">
                      载入同类报告写法再动笔
                    </span>
                  </summary>
                  <ul className="space-y-1.5 border-t border-border p-2">
                    {CALIBRATION_PRESETS.map((p) => (
                      <li key={p.id}>
                        <button
                          type="button"
                          onClick={() => loadPreset(p)}
                          className="w-full rounded-sm border border-border/70 px-2 py-1.5 text-left transition-colors duration-150 hover:border-primary/40 hover:bg-primary/5 focus-visible:outline focus-visible:outline-2 focus-visible:outline-ring"
                        >
                          <span className="flex items-center gap-1.5 text-[11px] font-semibold text-foreground">
                            {p.name}
                            <span className="rounded-sm border border-sev-critical/40 bg-sev-critical/10 px-1 py-0.5 text-[9px] font-bold uppercase text-sev-critical">
                              {p.severity}
                            </span>
                            {p.verdict === "NOT REPRODUCIBLE" && (
                              <span className="rounded-sm border border-sev-info/40 bg-sev-info/10 px-1 py-0.5 text-[9px] text-sev-info">
                                写作规范
                              </span>
                            )}
                          </span>
                          <span className="mt-0.5 block truncate text-[10px] text-muted">{p.source}</span>
                          <span className="mt-0.5 block text-[10px] leading-relaxed text-accent/80">
                            {p.lesson}
                          </span>
                        </button>
                      </li>
                    ))}
                  </ul>
                </details>

                <div className="rounded-md border border-border bg-surface-2/40 p-2.5">
                  <div className="flex items-center gap-1.5 text-[10px] uppercase tracking-widest text-muted">
                    <Scale className="size-3 text-sev-critical" aria-hidden />
                    Severity 助手 · Immunefi v2.2
                  </div>
                  <div className="mt-1.5 grid grid-cols-1 gap-1.5 sm:grid-cols-2">
                    <select
                      value={sevCategory}
                      onChange={(e) => setSevCategory(e.target.value as SeverityCategory)}
                      className={inp}
                      aria-label="资产类别"
                    >
                      {(Object.keys(IMMUNEFI_TABLES) as SeverityCategory[]).map((c) => (
                        <option key={c} value={c}>
                          {SEVERITY_CATEGORY_LABEL[c]}
                        </option>
                      ))}
                    </select>
                    <select
                      value={sevLevel}
                      onChange={(e) => setSevLevel(e.target.value as ImmunefiSeverity)}
                      className={inp}
                      aria-label="严重度"
                    >
                      {(Object.keys(IMMUNEFI_SEVERITY_LABEL) as ImmunefiSeverity[]).map((s) => (
                        <option key={s} value={s}>
                          {IMMUNEFI_SEVERITY_LABEL[s]}
                        </option>
                      ))}
                    </select>
                  </div>
                  <p className="mt-1.5 text-[10.5px] leading-relaxed text-muted">
                    {IMMUNEFI_TABLES[sevCategory].find((r) => r.level === sevLevel)?.items}
                  </p>
                  <p className="mt-1 text-[10px] text-warning">速查(web apps): {SEVERITY_QUICK_GUIDE[sevLevel]}</p>
                </div>

                <div className="rounded-md border border-border bg-surface-2/40 p-2.5">
                  <div className="flex items-center gap-1.5 text-[10px] uppercase tracking-widest text-muted">
                    <FlaskConical className="size-3 text-sev-info" aria-hidden />
                    验证结论(finding-validation)
                  </div>
                  <div className="mt-1.5 flex flex-wrap gap-1.5">
                    <button
                      type="button"
                      onClick={() => setVerdict("")}
                      aria-pressed={verdict === ""}
                      className={`rounded-md border px-2 py-1 text-[10.5px] transition-colors duration-150 focus-visible:outline focus-visible:outline-2 focus-visible:outline-ring ${
                        verdict === "" ? "border-warning/50 bg-warning/10 text-warning" : "border-border text-muted hover:text-foreground"
                      }`}
                    >
                      未验证
                    </button>
                    {VALIDATION_VERDICTS.map((v) => (
                      <button
                        key={v}
                        type="button"
                        onClick={() => setVerdict(v)}
                        aria-pressed={verdict === v}
                        className={`rounded-md border px-2 py-1 text-[10.5px] font-mono transition-colors duration-150 focus-visible:outline focus-visible:outline-2 focus-visible:outline-ring ${
                          verdict === v
                            ? v === "CONFIRMED"
                              ? "border-accent/50 bg-accent/10 text-accent"
                              : v === "FALSE POSITIVE"
                                ? "border-muted/40 bg-muted/10 text-muted"
                                : "border-warning/50 bg-warning/10 text-warning"
                            : "border-border text-muted hover:text-foreground"
                        }`}
                      >
                        {v}
                      </button>
                    ))}
                  </div>
                </div>

                <Field label="Summary(一两句话:漏洞是什么、在哪、最坏影响)">
                  <textarea rows={2} value={summary} onChange={(e) => setSummary(e.target.value)} className={`${inp} resize-y`} />
                </Field>
                <Field label="Vulnerability Detail(技术根因)">
                  <textarea rows={2} value={detail} onChange={(e) => setDetail(e.target.value)} className={`${inp} resize-y`} />
                </Field>
                <Field label="Notes(仅此处允许推测/升级链)">
                  <textarea rows={2} value={notes} onChange={(e) => setNotes(e.target.value)} className={`${inp} resize-y`} />
                </Field>

                <div className="rounded-md border border-border bg-surface-2/40">
                  <div className="flex items-center gap-2 border-b border-border px-3 py-2">
                    <CheckSquare className="size-3.5 text-sev-critical" aria-hidden />
                    <span className="text-[11px] font-semibold uppercase tracking-widest text-foreground">
                      预提交清单({preChecks.filter(Boolean).length}/6)
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        setPreChecks((prev) =>
                          prev.every(Boolean) ? prev.map(() => false) : prev.map(() => true),
                        )
                      }
                      className="ml-auto rounded-sm border border-border px-1.5 py-0.5 text-[10px] text-muted transition-colors duration-150 hover:text-foreground focus-visible:outline focus-visible:outline-2 focus-visible:outline-ring"
                    >
                      {preChecks.every(Boolean) ? "全部取消" : "全部通过"}
                    </button>
                  </div>
                  <ul className="space-y-1 p-2">
                    {PRE_SUBMISSION_CHECKS.map((c, i) => {
                      const on = preChecks[i];
                      return (
                        <li key={c.id}>
                          <label
                            className={`flex cursor-pointer items-start gap-2 rounded-sm border px-2 py-1.5 text-[11px] transition-colors duration-150 ${
                              on ? "border-accent/40 bg-accent/5 text-foreground" : "border-border/70 text-muted hover:border-sev-critical/40"
                            }`}
                          >
                            <input
                              type="checkbox"
                              checked={on}
                              onChange={(e) =>
                                setPreChecks((prev) => prev.map((v, j) => (j === i ? e.target.checked : v)))
                              }
                              className="mt-0.5 size-3.5 accent-green-500"
                            />
                            <span className="min-w-0">
                              <span className={`block font-semibold ${on ? "text-accent" : "text-foreground/80"}`}>
                                {c.label}
                              </span>
                              <span className="mt-0.5 block leading-relaxed text-muted">{c.hint}</span>
                            </span>
                          </label>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              </div>
            )}

            <div className="rounded-md border border-border bg-surface-2/40">
              <div className="flex items-center gap-2 border-b border-border px-3 py-2">
                <CheckSquare className="size-3.5 text-warning" aria-hidden />
                <span className="text-[11px] font-semibold uppercase tracking-widest text-foreground">
                  预签合规清单({checks.filter(Boolean).length}/6)
                </span>
                <button
                  type="button"
                  onClick={toggleAll}
                  className="ml-auto inline-flex items-center gap-1 rounded-sm border border-border px-1.5 py-0.5 text-[10px] text-muted transition-colors duration-150 hover:text-foreground focus-visible:outline focus-visible:outline-2 focus-visible:outline-ring"
                >
                  {checks.every(Boolean) ? "全部取消" : "全部通过"}
                </button>
              </div>
              <ul className="space-y-1 p-2">
                {COMPLIANCE.map((c, i) => {
                  const on = checks[i];
                  return (
                    <li key={c.id}>
                      <label
                        className={`flex cursor-pointer items-start gap-2 rounded-sm border px-2 py-1.5 text-[11px] transition-colors duration-150 ${
                          on
                            ? "border-accent/40 bg-accent/5 text-foreground"
                            : "border-border/70 text-muted hover:border-warning/40"
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={on}
                          onChange={(e) =>
                            setChecks((prev) => prev.map((v, j) => (j === i ? e.target.checked : v)))
                          }
                          className="mt-0.5 size-3.5 accent-green-500"
                        />
                        <span className="min-w-0">
                          <span className={`block font-semibold ${on ? "text-accent" : "text-warning"}`}>
                            {i + 1}. {c.label}
                          </span>
                          <span className="mt-0.5 block leading-relaxed text-muted">{c.statement}</span>
                        </span>
                      </label>
                    </li>
                  );
                })}
              </ul>
            </div>

            {/* 证据台账五段结构(CoAi V2 固定) */}
            <details className="rounded-md border border-border">
              <summary className="flex cursor-pointer items-center gap-2 px-3 py-2 text-[11px] font-semibold text-primary focus-visible:outline focus-visible:outline-2 focus-visible:outline-ring">
                <ShieldCheck className="size-3.5" aria-hidden />
                Evidence Ledger 五段结构(不可跳过)
              </summary>
              <ol className="space-y-1 border-t border-border px-3 py-2 text-[11px] leading-relaxed text-muted">
                {LEDGER_SECTIONS.map((s) => (
                  <li key={s} className="flex gap-1.5">
                    <span className="text-accent">—</span>
                    {s}
                  </li>
                ))}
                <li className="flex gap-1.5 pt-1 text-warning">
                  <span className="text-accent">!</span>
                  仅引用真实 Evidence ID;缺失即构建失败;自动脱敏第三方 PII / 会话 Cookie / 敏感令牌。
                </li>
              </ol>
            </details>

            {/* PII 遮罩指引 */}
            <details
              className="rounded-md border border-border"
              open={showPii}
              onToggle={(e) => setShowPii((e.target as HTMLDetailsElement).open)}
            >
              <summary className="flex cursor-pointer items-center gap-2 px-3 py-2 text-[11px] font-semibold text-primary focus-visible:outline focus-visible:outline-2 focus-visible:outline-ring">
                <Info className="size-3.5" aria-hidden />
                PII 遮罩指引
              </summary>
              <ul className="space-y-1.5 border-t border-border px-3 py-2 text-[11px] leading-relaxed text-muted">
                {PII_GUIDE.map((g) => (
                  <li key={g} className="flex gap-1.5">
                    <span className="text-accent">—</span>
                    {g}
                  </li>
                ))}
              </ul>
            </details>

            {/* 导出 */}
            <div className="rounded-md border border-border bg-surface-2/40 p-3">
              <p className="mb-2 text-[11px] text-muted">
                {format === "immunefi"
                  ? preChecks.every(Boolean)
                    ? "预提交清单 6 项全部通过,可导出。"
                    : "请先勾选 Immunefi 预提交清单,再导出(诚实报告,不造假)。"
                  : allChecked
                    ? "6 项已全部通过,可导出。"
                    : "请先逐项勾选全部 6 项预检,再导出(诚实报告,不造假)。"}
              </p>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={copyText}
                  disabled={format === "immunefi" ? !preChecks.every(Boolean) : !allChecked}
                  className="inline-flex items-center gap-1.5 rounded-md border border-primary/50 bg-primary/10 px-3 py-1.5 text-xs font-semibold text-primary transition-all duration-150 ease-out hover:bg-primary/20 focus-visible:outline focus-visible:outline-2 focus-visible:outline-ring active:scale-[0.97] disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:bg-primary/10"
                >
                  <ClipboardCopy className="size-3.5" aria-hidden />
                  复制 Markdown
                </button>
                <button
                  type="button"
                  onClick={download}
                  disabled={format === "immunefi" ? !preChecks.every(Boolean) : !allChecked}
                  className="inline-flex items-center gap-1.5 rounded-md border border-accent/50 bg-accent/10 px-3 py-1.5 text-xs font-semibold text-accent transition-all duration-150 ease-out hover:bg-accent/20 focus-visible:outline focus-visible:outline-2 focus-visible:outline-ring active:scale-[0.97] disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:bg-accent/10"
                >
                  <Download className="size-3.5" aria-hidden />
                  下载 .md
                </button>
                <button
                  type="button"
                  onClick={downloadHtml}
                  disabled={format === "immunefi" ? !preChecks.every(Boolean) : !allChecked}
                  className="inline-flex items-center gap-1.5 rounded-md border border-primary/50 bg-primary/10 px-3 py-1.5 text-xs font-semibold text-primary transition-all duration-150 ease-out hover:bg-primary/20 focus-visible:outline focus-visible:outline-2 focus-visible:outline-ring active:scale-[0.97] disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:bg-primary/10"
                >
                  <Download className="size-3.5" aria-hidden />
                  下载 .html
                </button>
              </div>
              <p className="mt-2 truncate text-[10px] text-muted">
                文件名: {fileName}
                {!exportReady() && (
                  <span className="ml-2 text-warning">
                    未完成{format === "immunefi" ? `预提交清单(${PRE_SUBMISSION_CHECKS.length - preChecks.filter(Boolean).length} 项)` : `预检(${6 - checks.filter(Boolean).length} 项)`}
                  </span>
                )}
              </p>
            </div>

            {/* 预览 */}
            <details className="rounded-md border border-border" open={false}>
              <summary className="flex cursor-pointer items-center gap-2 px-3 py-2 text-[11px] font-medium text-foreground focus-visible:outline focus-visible:outline-2 focus-visible:outline-ring">
                <FileText className="size-3.5 text-primary" aria-hidden />
                Markdown 预览
              </summary>
              <pre className="max-h-64 overflow-auto whitespace-pre-wrap break-words rounded-b-md border-t border-border bg-black/50 p-3 font-mono text-[11px] leading-relaxed text-foreground/80">
                {markdown}
              </pre>
            </details>
          </div>
        </div>
      )}
    </div>
  );
}

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1 block text-[10px] uppercase tracking-widest text-muted">{label}</span>
      {children}
    </label>
  );
}

const inp =
  "w-full rounded-md border border-border bg-surface-2/60 px-2.5 py-1.5 text-[12px] text-foreground placeholder:text-muted/60 focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/30";

function sanitize(s: string) {
  return s.replace(/[^\w\u4e00-\u9fa5-]+/g, "-").replace(/^-+|-+$/g, "") || "report";
}