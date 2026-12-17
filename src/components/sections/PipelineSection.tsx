import { useEffect, useMemo, useRef, useState } from "react";
import { Pause, Play, Radar, ShieldAlert } from "lucide-react";
import {
  usePrograms,
  useReconRuns,
  upsertRun,
  type BountyProgram,
  type ReconRecord,
  type ReconRun,
} from "../../data/programs";
import { pushLog } from "../../data/logBus";
import { mergeDerivedFindings } from "../../data/findings";
import type { StageStatus } from "../../types";
import { Card, SectionTitle, StatusDot, ProgressBar } from "../ui";

/* ════════════════════════════════════════════════════════════════
   侦察流水线 · 真实接入版
   ────────────────────────────────────────────────────────────────
   数据源: 本地侦察后端 (npm run recon, http://127.0.0.1:8799)
   POST /api/recon/run  → NDJSON 流 { type: start|module_start|record|end }
   每次运行先经后端 scope-guard 校验,范围外目标返回 403 拒绝。
   ════════════════════════════════════════════════════════════════ */

const RECON_BASE = "http://127.0.0.1:8799";

interface Hypothesis {
  id: string;
  type: string;
  cwe: string;
  confidence: string;
  title: string;
  endpoint: string;
  minVerification: string;
  criteria: string;
  note?: string;
}

const MODULE_LABEL: Record<string, string> = {
  dns: "DNS 记录",
  http: "HTTP 响应头",
  tls: "TLS 证书",
  wellknown: "robots/security.txt",
  crtsh: "证书透明度",
  wayback: "Wayback 历史",
};

interface ModuleState {
  id: string;
  status: StageStatus;
  ok?: boolean;
  detail: string;
}

const IDLE_MODULES: ModuleState[] = Object.entries(MODULE_LABEL).map(([id, label]) => ({
  id,
  status: "idle",
  detail: label,
}));

/** 从 scope 清单推导一个具体可解析的侦察目标(跳过 *.wildcard 条目) */
function pickTargetScope(scopes: string[]): string {
  return (
    scopes.find((s) => !s.startsWith("*.") && !s.includes("*")) ?? scopes[0]
  );
}

/** 只读入 accepted/hunting/reporting 阶段且已批准 scope 的程序 */
function runnablePrograms(programs: BountyProgram[]): BountyProgram[] {
  return programs.filter((p) => p.scopes.length > 0);
}

export function PipelineSection() {
  const programs = usePrograms();
  const eligible = useMemo(() => runnablePrograms(programs), [programs]);
  const [programId, setProgramId] = useState<string>("");
  const activeProgram = eligible.find((p) => p.id === programId) ?? eligible[0];
  const runs = useReconRuns(activeProgram?.id ?? "");

  const [modules, setModules] = useState<ModuleState[]>(IDLE_MODULES);
  const [running, setRunning] = useState(false);
  const [banner, setBanner] = useState<string | null>(null);
  const abortRef = useRef<AbortController | null>(null);
  const runRef = useRef<ReconRun | null>(null);

  /* ── Hunter: AI 候选假设状态 ── */
  const [hypotheses, setHypotheses] = useState<Hypothesis[]>([]);
  const [hypothesisSummary, setHypothesisSummary] = useState<{ totalHypotheses: number; byType: Record<string, number> } | null>(null);
  const [constrainedPrompt, setConstrainedPrompt] = useState("");
  const [hypLoading, setHypLoading] = useState(false);
  const [hypError, setHypError] = useState<string | null>(null);

  async function generateHypotheses() {
    if (!lastRun || hypLoading) return;
    setHypLoading(true);
    setHypError(null);
    try {
      const res = await fetch(`${RECON_BASE}/api/hunter/hypotheses`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ records: lastRun.records, target: lastRun.domain }),
      });
      const body = await res.json();
      if (!res.ok) throw new Error(body.error || `HTTP ${res.status}`);
      setHypotheses(body.hypotheses || []);
      setHypothesisSummary(body.summary || null);
      setConstrainedPrompt(body.constrainedPrompt || "");
      pushLog(`hunter: ${body.summary?.totalHypotheses ?? 0} 条候选假设已生成`, "agent");
    } catch (e) {
      setHypError((e as Error).message);
    } finally {
      setHypLoading(false);
    }
  }

  /* 首个可用程序自动选中 */
  useEffect(() => {
    if (!programId && eligible.length > 0) setProgramId(eligible[0].id);
  }, [eligible, programId]);

  /* StrictMode 双挂载:首次挂载立即卸载会误伤进行中的请求;挂载一帧后才启用中止清理 */
  useEffect(() => {
    let settled = false;
    requestAnimationFrame(() => (settled = true));
    return () => {
      if (settled) abortRef.current?.abort();
    };
  }, []);

  const overall = Math.round(
    (modules.filter((m) => m.status === "done").length / modules.length) * 100,
  );

  async function startRecon() {
    if (!activeProgram || running) return;
    const target = pickTargetScope(activeProgram.scopes);
    const run: ReconRun = {
      id: `R-${Date.now().toString(36)}`,
      domain: target,
      programId: activeProgram.id,
      startedAt: new Date().toISOString(),
      records: [],
    };
    runRef.current = run;
    setModules(IDLE_MODULES.map((m) => ({ ...m, status: "queued" })));
    setBanner(null);
    setRunning(true);
    pushLog(`recon: ${activeProgram.id} 开始被动侦察 ${target}`, "agent");

    const ac = new AbortController();
    abortRef.current = ac;
    try {
      const res = await fetch(`${RECON_BASE}/api/recon/run`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          target,
          programId: activeProgram.id,
          programName: activeProgram.name,
          inScope: activeProgram.scopes,
          outOfScope: activeProgram.outOfScope ?? [],
        }),
        signal: ac.signal,
      });
      if (!res.ok) {
        const body = (await res.json().catch(() => null)) as { detail?: string } | null;
        setBanner(body?.detail ?? `侦察被拒绝 (HTTP ${res.status})`);
        pushLog(`recon: ${target} 被 scope guard 拒绝`, "error");
        setModules(IDLE_MODULES);
        setRunning(false);
        return;
      }
      if (!res.body) throw new Error("无响应流");

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buf = "";
      let done = false;
      while (!done) {
        const { value, done: d } = await reader.read();
        done = d;
        buf += decoder.decode(value ?? undefined, { stream: true });
        const lines = buf.split("\n");
        buf = lines.pop() ?? "";
        for (const line of lines) {
          if (!line.trim()) continue;
          const evt = JSON.parse(line) as {
            type: string;
            module?: string;
            label?: string;
            record?: ReconRecord;
          };
          if (evt.type === "module_start" && evt.module) {
            setModules((prev) =>
              prev.map((m) => (m.id === evt.module ? { ...m, status: "running" } : m)),
            );
          } else if (evt.type === "record" && evt.record) {
            const rec = evt.record;
            run.records.push(rec);
            setModules((prev) =>
              prev.map((m) =>
                m.id === rec.module
                  ? {
                      ...m,
                      status: "done",
                      ok: rec.ok,
                      detail: rec.ok
                        ? summarize(rec)
                        : `失败: ${rec.error ?? "未知错误"}`,
                    }
                  : m,
              ),
            );
          } else if (evt.type === "end") {
            run.finishedAt = evt.finishedAt as string | undefined;
          }
        }
      }
      upsertRun({ ...run, records: [...run.records] });
      const added = mergeDerivedFindings(run, activeProgram.id);
      pushLog(
        `recon: ${target} 完成 — ${run.records.filter((r) => r.ok).length}/${run.records.length} 模块成功 · 新发现 ${added} 条`,
        "ok",
      );
    } catch (e) {
      if ((e as Error).name !== "AbortError") {
        setBanner(
          "侦察后端不可达 — 请在项目目录运行 npm run recon 后重试(被动模式,仅访问授权目标)",
        );
        pushLog("recon: 后端连接失败", "error");
        setModules(IDLE_MODULES);
      }
    } finally {
      setRunning(false);
      abortRef.current = null;
    }
  }

  const lastRun = runs[0];

  return (
    <Card>
      <SectionTitle
        icon={Radar}
        title="侦察流水线 · 真实被动侦察"
        meta={`${MODULE_LABEL && Object.keys(MODULE_LABEL).length} modules · ${overall}%`}
        action={
          <div className="flex items-center gap-2">
            <select
              value={activeProgram?.id ?? ""}
              onChange={(e) => setProgramId(e.target.value)}
              disabled={running}
              aria-label="选择程序"
              className="max-w-[180px] rounded-md border border-border bg-surface-2 px-2 py-1 text-xs text-foreground"
            >
              {eligible.length === 0 && <option value="">无可用程序</option>}
              {eligible.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.id} {p.name}
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={running ? () => abortRef.current?.abort() : startRecon}
              disabled={!activeProgram}
              aria-pressed={running}
              className="inline-flex items-center gap-1.5 rounded-md border border-primary/50 bg-primary/10 px-2.5 py-1 text-xs font-semibold text-primary transition-all duration-150 ease-out hover:bg-primary/20 focus-visible:outline focus-visible:outline-2 focus-visible:outline-ring active:scale-[0.97] disabled:opacity-40"
            >
              {running ? (
                <>
                  <Pause className="size-3.5" aria-hidden /> 停止
                </>
              ) : (
                <>
                  <Play className="size-3.5" aria-hidden /> 开始侦察
                </>
              )}
            </button>
          </div>
        }
      />

      {banner && (
        <p className="mb-3 flex items-start gap-2 rounded-md border border-warning/40 bg-warning/10 px-2.5 py-2 text-[11px] text-warning">
          <ShieldAlert className="mt-0.5 size-3.5 shrink-0" aria-hidden />
          {banner}
        </p>
      )}

      {activeProgram && (
        <p className="mb-3 text-[11px] text-muted">
          目标: <span className="text-foreground">{pickTargetScope(activeProgram.scopes)}</span>
          <span className="mx-1 text-muted/70">
            (首个非通配 scope;完整清单 {activeProgram.scopes.length} 条)
          </span>
          <span className="mx-2">·</span>
          scope 校验: 后端白帽守卫仅允许 in-scope 域名
          <span className="mx-2">·</span>
          {runs.length > 0 && `历史运行 ${runs.length} 次`}
        </p>
      )}

      {lastRun && !running && (
        <p className="mb-3 text-[10px] text-muted">
          上次运行 {lastRun.startedAt.slice(0, 19).replace("T", " ")} →{" "}
          {lastRun.records.filter((r) => r.ok).length}/{lastRun.records.length} 模块成功
        </p>
      )}

      <ul className="space-y-3">
        {modules.map((m, i) => (
          <li key={m.id} className="flex gap-3">
            <div className="flex flex-col items-center">
              <StatusDot
                status={m.status === "done" ? "done" : m.status}
                pulse={m.status === "running"}
              />
              {i < modules.length - 1 && (
                <span className="mt-1 w-px flex-1 bg-border" aria-hidden />
              )}
            </div>
            <div className="min-w-0 flex-1 pb-1">
              <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
                <span className="text-[13px] font-semibold text-foreground">
                  {MODULE_LABEL[m.id] ?? m.id}
                </span>
                <span
                  className={`ml-auto shrink-0 text-[10px] tabular-nums ${
                    m.ok === false ? "text-warning" : "text-muted"
                  }`}
                >
                  {m.status === "done" ? (m.ok ? "成功" : "部分失败") : m.status === "running" ? "运行中" : m.status === "queued" ? "排队" : "就绪"}
                </span>
              </div>
              <p className="mt-0.5 truncate text-[11px] text-muted">{m.detail}</p>
              <div className="mt-1.5">
                <ProgressBar
                  value={m.status === "done" ? 100 : m.status === "running" ? 50 : 0}
                  tone={m.status === "done" ? (m.ok ? "accent" : "warning") : "primary"}
                />
              </div>
            </div>
          </li>
        ))}
      </ul>

      {/* ── Hunter: AI 候选假设 ─────────────────────────────── */}
      {lastRun && !running && (
        <div className="mt-4 border-t border-border pt-3">
          <div className="flex items-center gap-2">
            <span className="text-[11px] font-semibold uppercase tracking-widest text-primary">
              Hunter · AI 候选假设
            </span>
            <button
              type="button"
              onClick={generateHypotheses}
              disabled={hypLoading || !lastRun.records.length}
              className="ml-auto rounded-md border border-primary/50 bg-primary/10 px-2.5 py-1 text-[11px] font-semibold text-primary transition-all duration-150 hover:bg-primary/20 disabled:opacity-40"
            >
              {hypLoading ? "分析中…" : "从侦察结果生成"}
            </button>
          </div>

          {hypError && (
            <p role="alert" className="mt-2 rounded-sm border border-destructive/40 bg-destructive/10 px-2 py-1 text-[10px] text-destructive">
              {hypError}
            </p>
          )}

          {hypotheses.length > 0 && (
            <>
              <p className="mt-2 text-[10px] text-muted">
                共 {hypothesisSummary?.totalHypotheses ?? hypotheses.length} 条 ·{" "}
                {JSON.stringify(hypothesisSummary?.byType ?? {})} · AI 只生成假设不生成结论
              </p>
              <ul className="mt-2 space-y-2">
                {hypotheses.map((h) => (
                  <li key={h.id} className="rounded-md border border-border bg-surface-2/40 p-2">
                    <div className="flex flex-wrap items-baseline gap-x-2">
                      <span className="text-[11px] font-semibold text-foreground">{h.title}</span>
                      <span className="ml-auto shrink-0 rounded-sm border border-sev-info/40 bg-sev-info/10 px-1.5 py-0.5 text-[9px] font-semibold text-sev-info">
                        {h.confidence}
                      </span>
                    </div>
                    <p className="mt-1 truncate text-[10px] text-muted">端点: {h.endpoint} · {h.cwe}</p>
                    <p className="mt-1 text-[10px] leading-relaxed text-muted">
                      验证: {h.minVerification}
                    </p>
                    <p className="mt-0.5 text-[10px] leading-relaxed text-muted/80">判定: {h.criteria}</p>
                  </li>
                ))}
              </ul>
              <details className="mt-2 rounded-md border border-border">
                <summary className="cursor-pointer px-2 py-1.5 text-[10px] font-semibold text-primary">
                  约束版 AI 提示词（复制到 LLM 深度分析）
                </summary>
                <pre className="max-h-40 overflow-auto whitespace-pre-wrap break-words bg-black/50 p-2 font-mono text-[10px] text-foreground/80">
                  {constrainedPrompt}
                </pre>
              </details>
            </>
          )}
        </div>
      )}
    </Card>
  );
}

/* ── 每个模块一行摘要 ─────────────────────────────────────────── */

function summarize(rec: ReconRecord): string {
  const d = rec.data as Record<string, unknown> | null;
  if (!d) return "完成";
  switch (rec.module) {
    case "dns": {
      const a = (d.A as string[]) ?? [];
      const mx = (d.MX as { exchange: string }[]) ?? [];
      return `A×${a.length} MX×${mx.length}${a.length ? ` · ${a.slice(0, 2).join(", ")}` : ""}`;
    }
    case "http": {
      const h = (d.headers as Record<string, string>) ?? {};
      return `HTTP ${(d.status as number) ?? "?"} · ${Object.keys(h).length} 响应头`;
    }
    case "tls": {
      return `${(d.subject as string) ?? "?"} · ${(d.protocol as string) ?? "?"} · 剩余 ${(d.daysLeft as number) ?? "?"} 天`;
    }
    case "wellknown": {
      const hasRobots = !!d.robots;
      const hasSec = !!d.securityTxt;
      return `robots.txt ${hasRobots ? "有" : "无"} · security.txt ${hasSec ? "有" : "无"}`;
    }
    case "crtsh": {
      const subs = (d.subdomains as string[]) ?? [];
      return `证书 ${d.totalCerts ?? 0} 张 · 子域 ${subs.length} 个${subs.length ? ` · ${subs.slice(0, 3).join(", ")}` : ""}`;
    }
    case "wayback": {
      return `历史 URL ${(d.total as number) ?? 0} 条`;
    }
    default:
      return "完成";
  }
}
