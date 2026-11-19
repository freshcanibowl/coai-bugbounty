import { useState } from "react";
import {
  Activity,
  Boxes,
  Bug,
  ChevronsLeft,
  ChevronsRight,
  Crosshair,
  GitPullRequest,
  LayoutDashboard,
  Radar,
  ShieldCheck,
} from "lucide-react";
import { CAMPAIGN_ID, MODEL_FALLBACK, MODEL_PRIMARY, SCOPE } from "../data/mock";

export const SECTIONS = [
  { id: "overview", label: "状态总览", icon: LayoutDashboard },
  { id: "programs", label: "研究池", icon: Crosshair },
  { id: "pipeline", label: "流水线进度", icon: Radar },
  { id: "findings", label: "漏洞队列", icon: Bug },
  { id: "approvals", label: "审批中心", icon: ShieldCheck },
  { id: "registry", label: "工具健康", icon: Boxes },
  { id: "reports", label: "报告闭环", icon: GitPullRequest },
] as const;

export function Sidebar({
  active,
  onNavigate,
  pendingApprovals,
}: {
  active: string;
  onNavigate: (id: string) => void;
  pendingApprovals: number;
}) {
  const [collapsed, setCollapsed] = useState<boolean>(() => {
    try {
      return localStorage.getItem("bb-sidebar-collapsed") === "1";
    } catch {
      return false;
    }
  });

  const toggle = () => {
    setCollapsed((c) => {
      const next = !c;
      try {
        localStorage.setItem("bb-sidebar-collapsed", next ? "1" : "0");
      } catch {
        /* noop */
      }
      return next;
    });
  };

  return (
    <aside
      className={`flex h-full shrink-0 flex-col border-r border-border bg-surface/60 transition-[width] duration-200 ease-out ${
        collapsed ? "w-[60px]" : "w-60"
      }`}
      aria-label="分区导航"
    >
      {/* Brand */}
      <div className="flex items-center gap-2.5 border-b border-border px-3.5 py-4">
        <div className="grid size-8 shrink-0 place-items-center rounded-md border border-accent/50 bg-accent/10">
          <Activity className="size-4 text-accent" aria-hidden />
        </div>
        {!collapsed && (
          <div className="min-w-0">
            <p className="truncate text-sm font-bold tracking-wide text-foreground">
              CoAi Agent<span className="text-accent">.ops</span>
            </p>
            <p className="truncate text-[10px] uppercase tracking-widest text-muted">
              Security Ops Command
            </p>
          </div>
        )}
      </div>

      {/* Section nav (anchor scroll) */}
      <nav className="flex-1 space-y-1 overflow-y-auto px-2 py-3" aria-label="页面分区">
        {SECTIONS.map(({ id, label, icon: Icon }) => {
          const isActive = active === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => onNavigate(id)}
              aria-current={isActive ? "true" : undefined}
              title={collapsed ? label : undefined}
              className={`group relative flex w-full items-center gap-3 rounded-md border px-2.5 py-2 text-left text-[13px] transition-colors duration-150 focus-visible:outline focus-visible:outline-2 focus-visible:outline-ring ${
                isActive
                  ? "border-primary/40 bg-primary/10 font-semibold text-primary"
                  : "border-transparent text-muted hover:border-border hover:bg-surface-2 hover:text-foreground"
              }`}
            >
              {isActive && (
                <span
                  aria-hidden
                  className="absolute -left-2 top-1/2 h-5 w-[3px] -translate-y-1/2 rounded-full bg-primary"
                />
              )}
              <Icon className="size-4 shrink-0" aria-hidden />
              {!collapsed && <span className="truncate">{label}</span>}
              {!collapsed && id === "approvals" && pendingApprovals > 0 && (
                <span className="ml-auto rounded-sm border border-warning/50 bg-warning/15 px-1.5 py-0.5 text-[10px] font-bold text-warning tabular-nums">
                  {pendingApprovals}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      {/* Footer: scope + models */}
      {!collapsed && (
        <div className="space-y-2 border-t border-border px-3 py-3">
          <div className="rounded-md border border-border bg-surface-2/60 px-2.5 py-2">
            <p className="text-[10px] uppercase tracking-widest text-muted">Scope</p>
            <p className="mt-0.5 line-clamp-2 text-[11px] leading-snug text-foreground">{SCOPE}</p>
            <p className="mt-1 text-[10px] text-accent">campaign / {CAMPAIGN_ID}</p>
          </div>
          <div className="text-[10px] text-muted">
            <div className="flex items-center gap-1.5">
              <span className="inline-block size-1.5 rounded-full bg-accent" />
              <span className="truncate">{MODEL_PRIMARY} (主)</span>
            </div>
            <div className="mt-1 flex items-center gap-1.5">
              <span className="inline-block size-1.5 rounded-full bg-warning" />
              <span className="truncate">{MODEL_FALLBACK} (降级)</span>
            </div>
          </div>
          <p className="mt-2 text-[10px] leading-snug text-muted/80">
            所有者 Corwin Lim · 白帽技术专用 · 未授权禁止使用
          </p>
        </div>
      )}

      <button
        type="button"
        onClick={toggle}
        aria-label={collapsed ? "展开侧边栏" : "收起侧边栏"}
        className="flex w-full items-center justify-center gap-2 border-t border-border py-2.5 text-muted transition-colors duration-150 hover:bg-surface-2 hover:text-foreground focus-visible:outline focus-visible:outline-2 focus-visible:outline-ring"
      >
        {collapsed ? (
          <ChevronsRight className="size-4" aria-hidden />
        ) : (
          <ChevronsLeft className="size-4" aria-hidden />
        )}
      </button>
    </aside>
  );
}