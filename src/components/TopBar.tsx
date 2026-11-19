import { useEffect, useRef, useState } from "react";
import { Cpu, MessageSquare, Plus, ShieldCheck, Timer } from "lucide-react";
import { MODEL_FALLBACK, MODEL_PRIMARY } from "../data/mock";
import { ChatPanel } from "./ChatPanel";

function useClock() {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(t);
  }, []);
  return now.toLocaleTimeString("zh-CN", { hour12: false });
}

export function TopBar({
  pendingApprovals,
  agentsOnline,
  runningStages,
  onNewProgram,
}: {
  pendingApprovals: number;
  agentsOnline: number;
  runningStages: number;
  onNewProgram: () => void;
}) {
  const clock = useClock();
  const [chatOpen, setChatOpen] = useState(false);
  const btnRef = useRef<HTMLButtonElement>(null);

  return (
    <header className="relative flex h-12 shrink-0 items-center gap-3 border-b border-border bg-surface/60 px-4">
      <div className="flex items-center gap-2">
        <span className="text-[11px] uppercase tracking-widest text-muted">CoAi Agent</span>
        <span className="text-border">/</span>
        <span
          className="text-[11px] font-semibold text-accent"
          title="所有者 Corwin Lim · 白帽技术专用 · 未授权禁止使用"
        >
          AUTHORIZED
        </span>
        <span className="hidden text-[11px] text-muted lg:inline">Corwin Lim · 白帽专用</span>
      </div>

      <div className="ml-auto flex items-center gap-3 text-[11px] text-muted">
        <span className="flex items-center gap-1.5">
          <Cpu className="size-3.5 text-primary" aria-hidden />
          <span className="hidden sm:inline">{MODEL_PRIMARY}</span>
          <span className="text-border">|</span>
          <span className="hidden md:inline">{MODEL_FALLBACK}</span>
        </span>
        <span className="flex items-center gap-1.5">
          <span className="inline-block size-1.5 rounded-full bg-accent live-dot" />
          {agentsOnline} agents
        </span>
        {runningStages > 0 && (
          <span className="hidden items-center gap-1.5 sm:flex">
            <span className="inline-block size-1.5 rounded-full bg-primary" />
            {runningStages} stages
          </span>
        )}
        <span className="flex items-center gap-1.5">
          <ShieldCheck className="size-3.5 text-warning" aria-hidden />
          {pendingApprovals} 待审批
        </span>
        <span className="flex items-center gap-1.5 tabular-nums">
          <Timer className="size-3.5 text-sev-info" aria-hidden />
          {clock}
        </span>

        {/* 新增 Program(与研究池联动) */}
        <button
          type="button"
          onClick={onNewProgram}
          className="hidden items-center gap-1 rounded-md border border-accent/50 bg-accent/10 px-2 py-1 text-[11px] font-semibold text-accent transition-all duration-150 ease-out hover:bg-accent/20 focus-visible:outline focus-visible:outline-2 focus-visible:outline-ring active:scale-[0.97] sm:inline-flex"
        >
          <Plus className="size-3.5" aria-hidden />
          新增 Program
        </button>

        {/* 研究员助手聊天气泡 */}
        <button
          ref={btnRef}
          type="button"
          onClick={() => setChatOpen((o) => !o)}
          aria-label="研究员助手"
          aria-expanded={chatOpen}
          title="研究员助手"
          className={`relative rounded-md border p-1.5 transition-all duration-150 ease-out focus-visible:outline focus-visible:outline-2 focus-visible:outline-ring active:scale-[0.97] ${
            chatOpen
              ? "border-primary/60 bg-primary/20 text-primary"
              : "border-border text-muted hover:border-primary/40 hover:text-primary"
          }`}
        >
          <MessageSquare className="size-4" aria-hidden />
          {chatOpen && (
            <span className="absolute -right-0.5 -top-0.5 size-2 rounded-full bg-primary shadow-[0_0_6px_var(--color-primary)]" />
          )}
        </button>
      </div>

      <ChatPanel open={chatOpen} onClose={() => setChatOpen(false)} />
    </header>
  );
}