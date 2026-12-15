import { useSyncExternalStore } from "react";
import type { Finding, Severity, ValidationVerdict } from "../types";
import type { ReconRun } from "./programs";

/* ════════════════════════════════════════════════════════════════
   发现队列 · 从真实侦察记录转换为结构化 findings
   localStorage["bbp.findings.v1"] — 按程序聚合
   约束: 被动侦察只产生低置信候选;接管类仅标记 candidate,不验证。
   ════════════════════════════════════════════════════════════════ */

const STORAGE_KEY = "bbp.findings.v1";

const SECURITY_HEADERS: { name: string; severity: Severity; why: string; fix: string }[] = [
  {
    name: "strict-transport-security",
    severity: "medium",
    why: "缺少 HSTS,允许 SSL 剥离/降级攻击",
    fix: "添加 Strict-Transport-Security: max-age=31536000; includeSubDomains; preload",
  },
  {
    name: "content-security-policy",
    severity: "medium",
    why: "缺少 CSP,XSS 缓解面缺失",
    fix: "配置 Content-Security-Policy(先 report-only 灰度)",
  },
  {
    name: "x-content-type-options",
    severity: "low",
    why: "缺少 nosniff,MIME 嗅探风险",
    fix: "添加 X-Content-Type-Options: nosniff",
  },
  {
    name: "x-frame-options",
    severity: "low",
    why: "缺少 frame 防护,可被点击劫持",
    fix: "添加 X-Frame-Options: DENY 或 CSP frame-ancestors",
  },
  {
    name: "referrer-policy",
    severity: "low",
    why: "缺少 Referrer-Policy,可能泄露内部 URL/参数",
    fix: "添加 Referrer-Policy: strict-origin-when-cross-origin",
  },
  {
    name: "permissions-policy",
    severity: "info",
    why: "缺少 Permissions-Policy,浏览器能力未收紧",
    fix: "添加 Permissions-Policy 限制 camera/microphone/geolocation 等",
  },
];

interface DerivedFinding {
  title: string;
  severity: Severity;
  confidence: number;
  evidence: string;
  remediation: string;
  candidate?: boolean;
}

/** 把一次侦察 run 的记录转成 finding 草稿 */
export function deriveFindings(run: ReconRun): DerivedFinding[] {
  const out: DerivedFinding[] = [];
  for (const rec of run.records) {
    const d = rec.data as Record<string, unknown> | null;
    if (rec.module === "http" && rec.ok && d) {
      const headers = (d.headers ?? {}) as Record<string, string>;
      for (const h of SECURITY_HEADERS) {
        if (!headers[h.name]) {
          out.push({
            title: `缺少安全响应头 ${h.name}`,
            severity: h.severity,
            confidence: 100,
            evidence: `GET https://${run.domain}/ 返回 ${d.status},响应头中无 ${h.name}。`,
            remediation: h.fix,
          });
        }
      }
      const cookies = headers["set-cookie"] ?? "";
      if (cookies && !/httponly/i.test(cookies)) {
        out.push({
          title: "Cookie 未设置 HttpOnly",
          severity: "medium",
          confidence: 80,
          evidence: `Set-Cookie 缺少 HttpOnly 标志: ${cookies.slice(0, 120)}`,
          remediation: "会话 Cookie 添加 HttpOnly;SameSite=Lax 起步。",
        });
      }
    }
    if (rec.module === "tls" && rec.ok && d) {
      const daysLeft = d.daysLeft as number | undefined;
      if (typeof daysLeft === "number" && daysLeft < 30) {
        out.push({
          title: `TLS 证书 ${daysLeft < 0 ? "已过期" : `即将过期(${daysLeft} 天)`}`,
          severity: daysLeft < 0 ? "high" : "low",
          confidence: 100,
          evidence: `证书 subject=${d.subject}, valid_to=${d.validTo}。`,
          remediation: "续期证书(ACME 自动化 recommended)。",
        });
      }
      if (d.authorized === false) {
        out.push({
          title: "TLS 证书链校验失败",
          severity: "high",
          confidence: 90,
          evidence: `authorizationError: ${d.authorizationError ?? "unknown"}`,
          remediation: "修复证书链(补全中间证书)。",
        });
      }
    }
    if (rec.module === "crtsh" && rec.ok && d) {
      const subs = (d.subdomains as string[]) ?? [];
      if (subs.length > 20) {
        out.push({
          title: `攻击面提示: 证书透明度暴露 ${subs.length} 个子域`,
          severity: "info",
          confidence: 100,
          evidence: `crt.sh 中 ${run.domain} 相关子域示例: ${subs.slice(0, 10).join(", ")}…`,
          remediation: "对子域清单做存在性盘点;未被认领的子域是接管(takeover)候选,需逐个人工确认。",
        });
      }
    }
    if (rec.module === "wellknown" && rec.ok && d) {
      if (!d.securityTxt) {
        out.push({
          title: "缺少 /.well-known/security.txt",
          severity: "info",
          confidence: 100,
          evidence: "未获取到 security.txt,研究者无标准上报渠道指引。",
          remediation: "发布 RFC 9116 security.txt,注明 Contact 与 Policy。",
        });
      }
    }
  }
  return out;
}

/* ── 存储层 ─────────────────────────────────────────────────────── */

function load(): Record<string, Finding[]> {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) return JSON.parse(raw) as Record<string, Finding[]>;
  } catch {
    /* reset */
  }
  return {};
}

const store: Record<string, Finding[]> = load();
const listeners = new Set<() => void>();

function persist() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(store));
  } catch {
    /* noop */
  }
}

const EMPTY_FINDINGS: Finding[] = [];
export function getFindingsByProgram(programId: string): Finding[] {
  return store[programId] ?? EMPTY_FINDINGS;
}

export function subscribeFindings(cb: () => void): () => void {
  listeners.add(cb);
  return () => listeners.delete(cb);
}

export function useFindings(programId: string): Finding[] {
  return useSyncExternalStore(subscribeFindings, () => getFindingsByProgram(programId));
}

/** 把一次 run 的派生发现合并入程序发现队列(按 title 去重) */
export function mergeDerivedFindings(run: ReconRun, programId: string): number {
  const derived = deriveFindings(run);
  const existing = store[programId] ?? [];
  const seen = new Set(existing.map((f) => f.title));
  const today = new Date().toISOString().slice(0, 10);
  const added: Finding[] = [];
  derived.forEach((d, i) => {
    if (seen.has(d.title)) return;
    added.push({
      id: `F-${run.id}-${i + 1}`,
      title: d.title,
      asset: run.domain,
      severity: d.severity,
      confidence: d.confidence,
      tool: `recon:${run.domain}`,
      status: "new",
      evidence: d.evidence,
      remediation: d.remediation,
      updatedAt: today,
    } as Finding);
  });
  if (added.length > 0) {
    /* 新数组引用 — useSyncExternalStore 依赖引用变化触发重渲染 */
    store[programId] = [...existing, ...added];
    persist();
    listeners.forEach((l) => l());
  }
  return added.length;
}

export function setFindingStatus(programId: string, id: string, status: Finding["status"]) {
  const list = store[programId] ?? [];
  const idx = list.findIndex((f) => f.id === id);
  if (idx === -1) return;
  /* 新数组引用 — useSyncExternalStore 依赖引用变化触发重渲染 */
  store[programId] = list.map((f, i) =>
    i === idx ? { ...f, status, updatedAt: new Date().toISOString().slice(0, 10) } : f,
  );
  persist();
  listeners.forEach((l) => l());
}

/**
 * 记录 finding-validation 结论。
 * CONFIRMED/PARTIALLY → status 联动为 verified;NOT REPRODUCIBLE 保持待人工(triaged);
 * FALSE POSITIVE → status 直接落为 false-positive。
 */
export function setFindingVerdict(
  programId: string,
  id: string,
  verdict: ValidationVerdict,
) {
  const list = store[programId] ?? [];
  const idx = list.findIndex((f) => f.id === id);
  if (idx === -1) return;
  const prev = list[idx];
  const nextStatus: Finding["status"] =
    verdict === "CONFIRMED" || verdict === "PARTIALLY CONFIRMED"
      ? "verified"
      : verdict === "FALSE POSITIVE"
        ? "false-positive"
        : "triaged";
  const today = new Date().toISOString().slice(0, 10);
  /* 新数组引用 — useSyncExternalStore 依赖引用变化触发重渲染 */
  store[programId] = list.map((f, i) =>
    i === idx
      ? {
          ...f,
          verdict,
          validatedAt: today,
          /* 曾被判误报的发现,只有正向 verdict 才重新打开;NOT REPRODUCIBLE 保持关闭 */
          status:
            prev.status === "false-positive" && verdict === "NOT REPRODUCIBLE"
              ? prev.status
              : nextStatus,
          updatedAt: today,
        }
      : f,
  );
  persist();
  listeners.forEach((l) => l());
}
