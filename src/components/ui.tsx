import type { ReactNode } from "react";
import type { LucideIcon } from "lucide-react";
import { Inbox } from "lucide-react";
import type { FindingStatus, LogLevel, Severity, ServerStatus, StageStatus } from "../types";

/* ── Severity badge ─────────────────────────────────────────── */

const sevClass: Record<Severity, string> = {
  critical: "bg-sev-critical/15 text-sev-critical border-sev-critical/40",
  high: "bg-sev-high/15 text-sev-high border-sev-high/40",
  medium: "bg-sev-medium/15 text-sev-medium border-sev-medium/40",
  low: "bg-sev-low/15 text-sev-low border-sev-low/40",
  info: "bg-sev-info/15 text-sev-info border-sev-info/40",
};

export const SEV_LABEL: Record<Severity, string> = {
  critical: "严重",
  high: "高危",
  medium: "中危",
  low: "低危",
  info: "提示",
};

export function SeverityBadge({ severity }: { severity: Severity }) {
  return (
    <span
      className={`inline-flex items-center rounded-sm border px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wider ${sevClass[severity]}`}
    >
      {SEV_LABEL[severity]}
    </span>
  );
}

/* ── Status pill (finding) ──────────────────────────────────── */

const findingStatusClass: Record<FindingStatus, string> = {
  new: "text-info border-info/40 bg-info/10",
  verified: "text-accent border-accent/40 bg-accent/10",
  triaged: "text-warning border-warning/40 bg-warning/10",
  isolated: "text-sev-high border-sev-high/40 bg-sev-high/10",
  "false-positive": "text-muted border-border bg-transparent",
  fixed: "text-primary border-primary/40 bg-primary/10",
};

export const FINDING_STATUS_LABEL: Record<FindingStatus, string> = {
  new: "NEW 新发现",
  verified: "VERIFIED 已验证",
  triaged: "TRIAGED 待人工",
  isolated: "ISOLATED 已隔离·待审批",
  "false-positive": "FP 误报",
  fixed: "FIXED 已修复",
};

export function FindingStatusBadge({ status }: { status: FindingStatus }) {
  return (
    <span
      className={`inline-flex items-center rounded-sm border px-2 py-0.5 text-[10px] font-semibold tracking-wider ${findingStatusClass[status]}`}
    >
      {FINDING_STATUS_LABEL[status]}
    </span>
  );
}

/* ── Status dot (server / stage) ────────────────────────────── */

const dotColor: Record<ServerStatus | StageStatus | "running", string> = {
  online: "bg-accent",
  idle: "bg-muted",
  degraded: "bg-warning",
  offline: "bg-destructive",
  done: "bg-accent",
  queued: "bg-warning",
  running: "bg-primary shadow-[0_0_8px_var(--color-primary)]",
  blocked: "bg-destructive",
};

export const STAGE_LABEL: Record<StageStatus, string> = {
  done: "完成",
  running: "运行中",
  queued: "排队中",
  idle: "就绪",
  blocked: "阻塞",
};

export function StatusDot({
  status,
  label,
  pulse,
}: {
  status: ServerStatus | StageStatus | "running";
  label?: string;
  pulse?: boolean;
}) {
  return (
    <span className="inline-flex items-center gap-2">
      <span
        aria-hidden
        className={`inline-block size-2 rounded-full ${dotColor[status]} ${pulse ? "live-dot" : ""}`}
      />
      {label && <span className="text-xs text-muted">{label}</span>}
    </span>
  );
}

/* ── Log level tag ──────────────────────────────────────────── */

export const LOG_LEVEL_CLASS: Record<LogLevel, string> = {
  info: "text-sev-info",
  ok: "text-accent",
  warn: "text-warning",
  error: "text-destructive",
  agent: "text-primary",
};

/* ── Panel / section ────────────────────────────────────────── */

export function Card({
  children,
  className = "",
  hover = false,
}: {
  children: ReactNode;
  className?: string;
  hover?: boolean;
}) {
  return (
    <section className={`panel ${hover ? "panel-hover" : ""} p-4 ${className}`}>{children}</section>
  );
}

export function SectionTitle({
  icon: Icon,
  title,
  meta,
  action,
}: {
  icon: LucideIcon;
  title: string;
  meta?: string;
  action?: ReactNode;
}) {
  return (
    <div className="mb-3 flex items-center gap-2.5">
      <Icon className="size-4 text-primary" aria-hidden />
      <h2 className="text-sm font-semibold uppercase tracking-widest text-foreground">{title}</h2>
      {meta && <span className="text-[11px] text-muted">/ {meta}</span>}
      <div className="ml-auto flex items-center gap-2">{action}</div>
    </div>
  );
}

/* ── Stat card ──────────────────────────────────────────────── */

export function StatCard({
  icon: Icon,
  label,
  value,
  delta,
  tone = "default",
}: {
  icon: LucideIcon;
  label: string;
  value: string;
  delta?: { text: string; up: boolean };
  tone?: "default" | "danger" | "warn" | "good";
}) {
  const tones = {
    default: "text-primary",
    danger: "text-destructive",
    warn: "text-warning",
    good: "text-accent",
  };
  return (
    <Card hover className="flex items-start justify-between gap-3">
      <div className="min-w-0">
        <p className="truncate text-[11px] uppercase tracking-wider text-muted">{label}</p>
        <p className={`mt-1.5 text-2xl font-bold tabular-nums ${tones[tone]}`}>{value}</p>
        {delta && (
          <p className={`mt-1 text-[11px] ${delta.up ? "text-accent" : "text-warning"}`}>
            {delta.up ? "▲" : "▼"} {delta.text}
          </p>
        )}
      </div>
      <div className={`rounded-md border p-2 ${tones[tone]} border-current/30 bg-current/5`}>
        <Icon className="size-5" aria-hidden />
      </div>
    </Card>
  );
}

/* ── Progress bar ───────────────────────────────────────────── */

export function ProgressBar({ value, tone = "primary" }: { value: number; tone?: "primary" | "accent" | "warning" }) {
  const tones = {
    primary: "bg-primary",
    accent: "bg-accent",
    warning: "bg-warning",
  };
  return (
    <div
      role="progressbar"
      aria-valuenow={value}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-label="progress"
      className="h-1.5 w-full overflow-hidden rounded-full bg-border/60"
    >
      <div
        className={`h-full rounded-full ${tones[tone]} transition-[width] duration-500 ease-out`}
        style={{ width: `${value}%` }}
      />
    </div>
  );
}

/* ── Empty state ────────────────────────────────────────────── */

export function EmptyState({
  title,
  hint,
  icon: Icon = Inbox,
}: {
  title: string;
  hint: string;
  icon?: LucideIcon;
}) {
  return (
    <div className="flex flex-col items-center justify-center gap-2 rounded-lg border border-dashed border-border py-12 text-center">
      <Icon className="size-8 text-muted" aria-hidden />
      <p className="text-sm font-medium text-foreground">{title}</p>
      <p className="max-w-xs text-xs text-muted">{hint}</p>
    </div>
  );
}

/* ── Small label ────────────────────────────────────────────── */

export function Kbd({ children }: { children: ReactNode }) {
  return (
    <kbd className="rounded-sm border border-border bg-surface-2 px-1.5 py-0.5 font-sans text-[10px] text-muted">
      {children}
    </kbd>
  );
}