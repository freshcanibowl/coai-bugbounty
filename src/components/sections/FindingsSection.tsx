import { useMemo, useState } from "react";
import { Bug, CheckCircle2, FileText, Filter, FlaskConical, GraduationCap, KeyRound, Scale, XCircle } from "lucide-react";
import { usePrograms, type BountyProgram } from "../../data/programs";
import { useFindings, setFindingStatus, setFindingVerdict } from "../../data/findings";
import { requestFindingPrefill } from "../../data/findingPrefill";
import type { Finding, FindingStatus, Severity, ValidationVerdict } from "../../types";
import { YwhReportPage } from "./YwhReportPage";
import {
  Card,
  EmptyState,
  FindingStatusBadge,
  SectionTitle,
  SeverityBadge,
  SEV_LABEL,
} from "../ui";

const SEV_ORDER: Severity[] = ["critical", "high", "medium", "low", "info"];

const sevBar: Record<Severity, string> = {
  critical: "bg-sev-critical",
  high: "bg-sev-high",
  medium: "bg-sev-medium",
  low: "bg-sev-low",
  info: "bg-sev-info",
};

type Filter = "all" | Severity;

const FILTERS: { id: Filter; label: string }[] = [
  { id: "all", label: "全部" },
  { id: "critical", label: "严重" },
  { id: "high", label: "高危" },
  { id: "medium", label: "中危" },
  { id: "low", label: "低危" },
  { id: "info", label: "提示" },
];

const statusKeys: Record<FindingStatus, string> = {
  new: "新",
  verified: "已验证",
  triaged: "待人工",
  isolated: "已隔离 · 等待人工审批验证",
  "false-positive": "误报",
  fixed: "已修复",
};

const VERDICTS: { v: ValidationVerdict; cls: string }[] = [
  { v: "CONFIRMED", cls: "border-accent/50 bg-accent/10 text-accent hover:bg-accent/20" },
  { v: "PARTIALLY CONFIRMED", cls: "border-warning/50 bg-warning/10 text-warning hover:bg-warning/20" },
  { v: "NOT REPRODUCIBLE", cls: "border-sev-info/50 bg-sev-info/10 text-sev-info hover:bg-sev-info/20" },
  { v: "FALSE POSITIVE", cls: "border-muted/50 bg-muted/10 text-muted hover:bg-muted/20" },
];

const VERDICT_BADGE: Record<ValidationVerdict, string> = {
  CONFIRMED: "border-accent/40 bg-accent/10 text-accent",
  "PARTIALLY CONFIRMED": "border-warning/40 bg-warning/10 text-warning",
  "NOT REPRODUCIBLE": "border-sev-info/40 bg-sev-info/10 text-sev-info",
  "FALSE POSITIVE": "border-muted/40 bg-muted/10 text-muted",
};

export function FindingsSection() {
  const programs = usePrograms();
  const [programId, setProgramId] = useState<string>("");
  const activeId = programs.find((p) => p.id === programId)?.id ?? programs[0]?.id ?? "";
  const findings = useFindings(activeId);
  const [filter, setFilter] = useState<Filter>("all");
  const [reportFinding, setReportFinding] = useState<{ f: Finding; p?: BountyProgram } | null>(null);

  const counts = useMemo(() => {
    const c = {} as Record<Severity, number>;
    SEV_ORDER.forEach((s) => (c[s] = 0));
    findings.forEach((f) => (c[f.severity] += 1));
    return c;
  }, [findings]);

  const maxCount = Math.max(1, ...SEV_ORDER.map((s) => counts[s]));
  const visible = filter === "all" ? findings : findings.filter((f) => f.severity === filter);

  const setStatus = (id: string, status: FindingStatus) => {
    if (activeId) setFindingStatus(activeId, id, status);
  };

  const setVerdict = (id: string, verdict: ValidationVerdict) => {
    if (activeId) setFindingVerdict(activeId, id, verdict);
  };

  return (
    <Card>
      <SectionTitle
        icon={Bug}
        title="漏洞队列 · 真实侦察发现"
        meta={`${findings.length} findings`}
        action={
          <select
            value={activeId}
            onChange={(e) => setProgramId(e.target.value)}
            aria-label="选择程序"
            className="max-w-[180px] rounded-md border border-border bg-surface-2 px-2 py-1 text-xs text-foreground"
          >
            {programs.length === 0 && <option value="">无程序</option>}
            {programs.map((p) => (
              <option key={p.id} value={p.id}>
                {p.id} {p.name}
              </option>
            ))}
          </select>
        }
      />

      {/* severity distribution — horizontal bars */}
      <div className="mb-4 space-y-1.5" role="img" aria-label="按严重程度分布">
        {SEV_ORDER.map((s) => (
          <div key={s} className="flex items-center gap-2 text-[11px]">
            <span className="w-8 shrink-0 text-muted">{SEV_LABEL[s]}</span>
            <div
              className="h-2.5 min-w-0 flex-1 overflow-hidden rounded-full bg-border/60"
              role="progressbar"
              aria-valuenow={counts[s]}
              aria-valuemin={0}
              aria-valuemax={maxCount}
              aria-label={`${SEV_LABEL[s]} ${counts[s]} 个`}
            >
              <div
                className={`h-full rounded-full ${sevBar[s]} transition-[width] duration-500 ease-out`}
                style={{ width: `${(counts[s] / maxCount) * 100}%` }}
              />
            </div>
            <span className="w-4 shrink-0 text-right tabular-nums text-foreground">{counts[s]}</span>
          </div>
        ))}
      </div>

      {/* filter chips */}
      <div className="mb-3 flex flex-wrap items-center gap-1.5">
        <Filter className="size-3.5 text-muted" aria-hidden />
        {FILTERS.map(({ id, label }) => (
          <button
            key={id}
            type="button"
            onClick={() => setFilter(id)}
            aria-pressed={filter === id}
            className={`rounded-sm border px-2 py-1 text-[11px] font-medium transition-colors duration-150 focus-visible:outline focus-visible:outline-2 focus-visible:outline-ring ${
              filter === id
                ? "border-primary/60 bg-primary/15 text-primary"
                : "border-border text-muted hover:border-primary/40 hover:text-foreground"
            }`}
          >
            {label}
          </button>
        ))}
        <span className="ml-auto text-[10px] tabular-nums text-muted">{visible.length} 条</span>
      </div>

      {/* findings table */}
      {visible.length === 0 ? (
        <EmptyState
          icon={Bug}
          title="该程序暂无真实发现"
          hint="在侦察流水线对该程序的 in-scope 域名运行被动侦察后,发现会自动进入这里。"
        />
      ) : (
        <ul className="divide-y divide-border/60">
          {visible.map((f) => (
            <li key={f.id} className="flex gap-3 py-2.5 first:pt-0 last:pb-0">
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-1.5">
                  <SeverityBadge severity={f.severity} />
                  <FindingStatusBadge status={f.status} />
                  {f.verdict && (
                    <span
                      className={`inline-flex items-center gap-1 rounded-sm border px-1.5 py-0.5 font-mono text-[10px] font-semibold ${VERDICT_BADGE[f.verdict]}`}
                      title={f.validatedAt ? `验证于 ${f.validatedAt}` : undefined}
                    >
                      <FlaskConical className="size-3" aria-hidden />
                      {f.verdict}
                    </span>
                  )}
                  {f.cve && f.cve !== "—" && (
                    <span className="rounded-sm border border-sev-info/40 bg-sev-info/10 px-1.5 py-0.5 text-[10px] text-sev-info">
                      {f.cve}
                    </span>
                  )}
                  <span className="ml-auto shrink-0 text-[10px] tabular-nums text-muted">
                    conf {f.confidence}%
                  </span>
                </div>
                <p className="mt-1 text-[13px] font-medium leading-snug text-foreground">
                  {f.id} · {f.title}
                </p>
                <p className="mt-0.5 truncate text-[11px] text-muted">
                  {f.asset} · {f.tool} · {f.updatedAt}
                </p>
              </div>

              {/* quick actions */}
              <div className="flex shrink-0 flex-col items-end justify-center gap-1.5">
                {f.status === "new" && (
                  <button
                    type="button"
                    onClick={() => setStatus(f.id, "verified")}
                    className="inline-flex items-center gap-1 rounded-sm border border-accent/40 bg-accent/10 px-2 py-1 text-[10px] font-semibold text-accent transition-all duration-150 ease-out hover:bg-accent/20 focus-visible:outline focus-visible:outline-2 focus-visible:outline-ring active:scale-[0.97]"
                  >
                    <CheckCircle2 className="size-3" aria-hidden />
                    验证
                  </button>
                )}
                {(f.status === "new" || f.status === "triaged") && (
                  <button
                    type="button"
                    onClick={() => setStatus(f.id, "false-positive")}
                    className="inline-flex items-center gap-1 rounded-sm border border-border px-2 py-1 text-[10px] text-muted transition-all duration-150 ease-out hover:border-destructive/50 hover:text-destructive focus-visible:outline focus-visible:outline-2 focus-visible:outline-ring active:scale-[0.97]"
                  >
                    <XCircle className="size-3" aria-hidden />
                    误报
                  </button>
                )}
                {f.status !== "new" && f.status !== "triaged" && (
                  <span className="text-[10px] text-muted">{statusKeys[f.status]}</span>
                )}

                {/* finding-validation 结论:4 类 verdict,选中后写入 store 并联动状态 */}
                <details className="group/verdict relative">
                  <summary
                    className={`inline-flex cursor-pointer list-none items-center gap-1 rounded-sm border px-2 py-1 text-[10px] font-semibold transition-all duration-150 ease-out focus-visible:outline focus-visible:outline-2 focus-visible:outline-ring [&::-webkit-details-marker]:hidden ${
                      f.verdict
                        ? "border-accent/40 bg-accent/10 text-accent"
                        : "border-sev-info/40 bg-sev-info/10 text-sev-info hover:bg-sev-info/20"
                    }`}
                    title="记录 finding-validation 验证结论(CONFIRMED 会联动为已验证)"
                  >
                    <FlaskConical className="size-3" aria-hidden />
                    {f.verdict ?? "验证结论"}
                  </summary>
                  <div className="absolute right-0 z-10 mt-1 flex w-max flex-col gap-1 rounded-md border border-border bg-surface p-1.5 shadow-lg">
                    {VERDICTS.map(({ v, cls }) => (
                      <button
                        key={v}
                        type="button"
                        onClick={(e) => {
                          setVerdict(f.id, v);
                          /* 选择后收起菜单 */
                          (e.currentTarget.closest("details") as HTMLDetailsElement | null)?.removeAttribute("open");
                        }}
                        aria-pressed={f.verdict === v}
                        className={`rounded-sm border px-2 py-1 text-left font-mono text-[10px] font-semibold transition-colors duration-150 focus-visible:outline focus-visible:outline-2 focus-visible:outline-ring ${cls} ${
                          f.verdict === v ? "ring-1 ring-ring" : ""
                        }`}
                      >
                        {v}
                      </button>
                    ))}
                  </div>
                </details>

                <button
                  type="button"
                  onClick={() =>
                    setReportFinding({ f, p: programs.find((x) => x.id === activeId) })
                  }
                  className="inline-flex items-center gap-1 rounded-sm border border-primary/40 bg-primary/10 px-2 py-1 text-[10px] font-semibold text-primary transition-all duration-150 ease-out hover:bg-primary/20 focus-visible:outline focus-visible:outline-2 focus-visible:outline-ring active:scale-[0.97]"
                >
                  <FileText className="size-3" aria-hidden />
                  YWH 报告
                </button>

                {/* Immunefi Composer 直达:验证过的发现一键预填报告 */}
                {f.verdict && f.verdict !== "FALSE POSITIVE" && activeId && (
                  <button
                    type="button"
                    onClick={() => requestFindingPrefill(activeId, f.id)}
                    className="inline-flex items-center gap-1 rounded-sm border border-sev-critical/40 bg-sev-critical/10 px-2 py-1 text-[10px] font-semibold text-sev-critical transition-all duration-150 ease-out hover:bg-sev-critical/20 focus-visible:outline focus-visible:outline-2 focus-visible:outline-ring active:scale-[0.97]"
                    title="带 verdict 直达 Immunefi 模板,自动预填 severity/summary/PoC"
                  >
                    <Scale className="size-3" aria-hidden />
                    Immunefi 报告
                  </button>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}

      {/* YWH 报告页(报告键 RPT-… / 附件引用 / 提交前预检) */}
      {reportFinding && (
        <YwhReportPage
          finding={reportFinding.f}
          program={reportFinding.p}
          onClose={() => setReportFinding(null)}
        />
      )}

      {/* AI 验证提示流:CodeBuddy Security Coach (Rookie/Veteran) */}
      <details className="mt-3 rounded-md border border-border bg-surface-2/40">
        <summary className="flex cursor-pointer items-center gap-2 px-3 py-2 text-[11px] font-semibold text-primary focus-visible:outline focus-visible:outline-2 focus-visible:outline-ring">
          <GraduationCap className="size-3.5" aria-hidden />
          AI 验证提示流 · CodeBuddy Security Coach
          <span className="ml-auto text-[10px] font-normal text-muted">单变量低风险验证 · 非攻击脚本生成器</span>
        </summary>
        <div className="space-y-3 border-t border-border px-3 py-3 text-[11px] leading-relaxed">
          <div>
            <p className="mb-1 font-semibold text-accent">Rookie 模式(每个代码块必须含以下结构)</p>
            <ul className="space-y-1 text-muted">
              <li>Hypothesis — 被交叉验证的逻辑缺陷</li>
              <li>Normal Expected Behavior — 应用在安全状态下应如何路由</li>
              <li>One-Variable Test — 唯一变更的变量(两账号 A/B 差异观察)</li>
              <li>Safe Success Signal — 不改变主机数据的「安全指纹」即表明缺陷存在</li>
              <li>Stop Conditions — 立即停止的硬性标志(账号锁定、短信成本、第三方数据、限流)</li>
              <li>Cleanup Steps — 删除本轮创建的所有测试数据</li>
              <li>若证据不足 → 明确说「证据缺失」,绝不补齐伪造</li>
            </ul>
          </div>
          <div>
            <p className="mb-1 font-semibold text-accent">Veteran 模式</p>
            <ul className="space-y-1 text-muted">
              <li>只减少基础解释 + 提高审查密度;权限、范围门、审批级别【不变】。</li>
              <li>任何候选:假设 → 范围依据 → 前置条件 → 单变量验证 → 误报检查 → 停止条件 → 证据捕获 → 清理 → 可报告性评估。</li>
            </ul>
          </div>
          <p className="rounded-sm border border-warning/30 bg-warning/10 px-2 py-1.5 text-muted">
            硬性禁止:多线程模糊器、凭据填充循环、WAF 绕过工具、批量 URL 枚举;不修改/删除非测试数据;不调用短信/邮件费用;不访问第三方数据。
          </p>
        </div>
      </details>
    </Card>
  );
}