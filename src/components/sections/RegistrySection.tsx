import { Boxes, Lock, Server, ShieldOff, Wrench } from "lucide-react";
import { mcpServers } from "../../data/mock";
import { Card, SectionTitle, StatusDot } from "../ui";
import type { ServerStatus } from "../../types";

const statusLabel: Record<ServerStatus, string> = {
  online: "在线",
  idle: "空闲",
  degraded: "降级",
  offline: "离线",
};

export function RegistrySection() {
  const online = mcpServers.filter((s) => s.status === "online").length;
  const gated = mcpServers.filter((s) => s.approvalGated).length;

  return (
    <Card>
      <SectionTitle
        icon={Boxes}
        title="工具注册"
        meta={`${mcpServers.length} servers · ${online} online · ${gated} gated`}
      />

      <ul className="grid grid-cols-1 gap-2 sm:grid-cols-2">
        {mcpServers.map((s) => (
          <li
            key={s.id}
            className="rounded-lg border border-border bg-surface-2/50 p-3 transition-colors duration-150 hover:border-primary/30"
          >
            <div className="flex items-center gap-2">
              <StatusDot status={s.status} pulse={s.status === "online"} />
              <span className="min-w-0 truncate text-[13px] font-semibold text-foreground">
                {s.name}
              </span>
              <span
                className={`ml-auto shrink-0 rounded-sm border px-1.5 py-0.5 text-[10px] ${
                  s.status === "online"
                    ? "border-accent/40 bg-accent/10 text-accent"
                    : s.status === "degraded"
                      ? "border-warning/40 bg-warning/10 text-warning"
                      : s.status === "offline"
                        ? "border-destructive/40 bg-destructive/10 text-destructive"
                        : "border-border text-muted"
                }`}
              >
                {statusLabel[s.status]}
              </span>
            </div>

            <p className="mt-1.5 truncate text-[11px] text-muted">{s.role}</p>

            <div className="mt-2 flex flex-wrap items-center gap-1.5 text-[10px]">
              <span className="inline-flex items-center gap-1 rounded-sm border border-border px-1.5 py-0.5 text-muted">
                <Wrench className="size-3" aria-hidden />
                {s.tools} tools
              </span>
              <span className="inline-flex items-center gap-1 rounded-sm border border-border px-1.5 py-0.5 text-muted">
                <Server className="size-3" aria-hidden />
                {s.transport}
              </span>
              {s.sandboxed ? (
                <span className="inline-flex items-center gap-1 rounded-sm border border-sev-low/40 bg-sev-low/10 px-1.5 py-0.5 text-sev-low">
                  <Lock className="size-3" aria-hidden />
                  沙箱
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 rounded-sm border border-warning/40 bg-warning/10 px-1.5 py-0.5 text-warning">
                  <ShieldOff className="size-3" aria-hidden />
                  无沙箱
                </span>
              )}
              {s.approvalGated && (
                <span className="rounded-sm border border-primary/40 bg-primary/10 px-1.5 py-0.5 text-primary">
                  审批门
                </span>
              )}
              {s.requiresApproval && (
                <span
                  className="rounded-sm border border-warning/40 bg-warning/10 px-1.5 py-0.5 text-warning"
                  title="人工确认后才执行"
                >
                  requires-approval
                </span>
              )}
            </div>

            <p className="mt-2 truncate text-[10px] text-muted">
              v{s.version} · <span className="text-sev-info/70">{s.endpoint}</span>
            </p>
          </li>
        ))}
      </ul>
    </Card>
  );
}