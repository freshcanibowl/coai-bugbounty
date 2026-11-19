import { Check, ShieldCheck, X } from "lucide-react";
import type { ApprovalRequest } from "../../types";
import { Card, EmptyState, SectionTitle } from "../ui";

const riskClass: Record<ApprovalRequest["risk"], string> = {
  high: "border-destructive/50 bg-destructive/10 text-destructive",
  medium: "border-warning/50 bg-warning/10 text-warning",
  low: "border-sev-low/50 bg-sev-low/10 text-sev-low",
};

const riskLabel: Record<ApprovalRequest["risk"], string> = {
  high: "高风险",
  medium: "中风险",
  low: "低风险",
};

export function ApprovalsSection({
  approvals,
  onDecide,
}: {
  approvals: ApprovalRequest[];
  onDecide: (id: string, status: "approved" | "denied") => void;
}) {
  const pending = approvals.filter((a) => a.status === "pending");
  const decided = approvals
    .filter((a) => a.status !== "pending")
    .slice()
    .reverse();

  return (
    <Card>
      <SectionTitle icon={ShieldCheck} title="审批中心" meta={`${pending.length} pending`} />

      {pending.length === 0 ? (
        <EmptyState
          icon={ShieldCheck}
          title="没有待审批操作"
          hint="Agent 提出的高风险操作会在这里等待你的批准或拒绝。"
        />
      ) : (
        <ul className="space-y-3">
          {pending.map((a) => (
            <li
              key={a.id}
              className="rounded-lg border border-border bg-surface-2/50 p-3 transition-colors duration-150 hover:border-primary/30"
            >
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-[11px] font-bold text-foreground">{a.id}</span>
                <span
                  className={`rounded-sm border px-1.5 py-0.5 text-[10px] font-semibold ${riskClass[a.risk]}`}
                >
                  {riskLabel[a.risk]}
                </span>
                {a.inScope ? (
                  <span className="rounded-sm border border-accent/40 bg-accent/10 px-1.5 py-0.5 text-[10px] text-accent">
                    范围内
                  </span>
                ) : (
                  <span className="rounded-sm border border-destructive/40 bg-destructive/10 px-1.5 py-0.5 text-[10px] text-destructive">
                    越界
                  </span>
                )}
                <span className="ml-auto text-[10px] text-muted">{a.requestedAt}</span>
              </div>

              <p className="mt-2 text-[13px] font-medium text-foreground">{a.operation}</p>
              <p className="mt-0.5 break-all rounded border border-border/60 bg-black/40 px-2 py-1.5 font-mono text-[10px] leading-relaxed text-primary">
                $ {a.action}
              </p>

              <dl className="mt-2 space-y-0.5 text-[11px]">
                <div className="flex gap-2">
                  <dt className="shrink-0 text-muted">目标</dt>
                  <dd className="min-w-0 truncate text-foreground">{a.target}</dd>
                </div>
                <div className="flex gap-2">
                  <dt className="shrink-0 text-muted">工具</dt>
                  <dd className="text-foreground">{a.tool}</dd>
                </div>
                <div className="flex gap-2">
                  <dt className="shrink-0 text-muted">限速</dt>
                  <dd className="text-foreground">{a.rateLimit}</dd>
                </div>
                <div className="flex gap-2">
                  <dt className="shrink-0 text-muted">理由</dt>
                  <dd className="text-muted">{a.reason}</dd>
                </div>
              </dl>

              <div className="mt-3 flex gap-2">
                <button
                  type="button"
                  onClick={() => onDecide(a.id, "approved")}
                  className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-md border border-accent/50 bg-accent/10 px-3 py-1.5 text-xs font-semibold text-accent transition-all duration-150 ease-out hover:bg-accent/20 focus-visible:outline focus-visible:outline-2 focus-visible:outline-ring active:scale-[0.97]"
                >
                  <Check className="size-3.5" aria-hidden />
                  批准执行
                </button>
                <button
                  type="button"
                  onClick={() => onDecide(a.id, "denied")}
                  className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-md border border-destructive/50 bg-destructive/10 px-3 py-1.5 text-xs font-semibold text-destructive transition-all duration-150 ease-out hover:bg-destructive/20 focus-visible:outline focus-visible:outline-2 focus-visible:outline-ring active:scale-[0.97]"
                >
                  <X className="size-3.5" aria-hidden />
                  拒绝
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}

      {/* recently decided */}
      {decided.length > 0 && (
        <div className="mt-4 border-t border-border pt-3">
          <p className="mb-2 text-[10px] uppercase tracking-widest text-muted">最近已处理</p>
          <ul className="space-y-1.5">
            {decided.slice(0, 3).map((a) => (
              <li key={a.id} className="flex items-center gap-2 text-[11px]">
                <span
                  className={`w-14 shrink-0 rounded-sm border px-1 py-0.5 text-center text-[10px] font-semibold ${
                    a.status === "approved"
                      ? "border-accent/40 bg-accent/10 text-accent"
                      : "border-destructive/40 bg-destructive/10 text-destructive"
                  }`}
                >
                  {a.status === "approved" ? "已批准" : "已拒绝"}
                </span>
                <span className="shrink-0 text-muted">{a.id}</span>
                <span className="truncate text-foreground/80">{a.operation}</span>
                {a.decidedBy && (
                  <span className="ml-auto shrink-0 text-[10px] text-muted">by {a.decidedBy}</span>
                )}
              </li>
            ))}
          </ul>
        </div>
      )}
    </Card>
  );
}