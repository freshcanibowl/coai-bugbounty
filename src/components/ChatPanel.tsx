import { useEffect, useRef, useState } from "react";
import { Bot, Check, ClipboardCopy, MessageSquare, Send, ShieldCheck, X } from "lucide-react";
import { addProgram, getPrograms, STAGE_LABEL, updateProgram } from "../data/programs";
import type { BountyProgram, ProgramDraft } from "../data/programs";
import { mcpServers } from "../data/mock";
import { parseCommand } from "../chat/commands";
import type { ChatCommand } from "../chat/commands";
import { PHASE_LABEL, RISK_LABEL, SKILLS } from "../chat/skills";
import type { SkillPak } from "../chat/skills";

/* ── 消息模型 ─────────────────────────────────────────────── */
type Msg =
  | { id: string; role: "user"; text: string }
  | {
      id: string;
      role: "assistant";
      text: string;
      kind?:
        | "text"
        | "workbuddy"
        | "preview-add"
        | "preview-edit"
        | "skill-list"
        | "skill-load"
        | "authorization";
      result?: ChatCommand;
    };

const CHAT_KEY = "bbp.chat.v1";
const CMD_HISTORY_KEY = "coai.chat.history.v1";
const MAX_MSGS = 50;
const MAX_HISTORY = 30;

function newId() {
  return Math.random().toString(36).slice(2, 10);
}

function buildWelcome(): Msg {
  return {
    id: newId(),
    role: "assistant",
    text: "战术控制台已就绪 · Planner Kernel 规则生效。\n高危操作 BLOCKED → 等待人工审批 (approval_required); 单变量验证; 证据留档。\n试试:技能 / 授权 <程序> / 添加 program / 列表 研究池 / /help。",
    kind: "text",
  };
}

function loadHistory(): Msg[] {
  try {
    const raw = localStorage.getItem(CHAT_KEY);
    if (raw) {
      const arr = JSON.parse(raw) as Msg[];
      if (Array.isArray(arr)) return arr.slice(-MAX_MSGS);
    }
  } catch {
    /* noop */
  }
  return [buildWelcome()];
}

function loadCommandHistory(): string[] {
  try {
    const raw = localStorage.getItem(CMD_HISTORY_KEY);
    if (raw) {
      const arr = JSON.parse(raw) as unknown;
      if (Array.isArray(arr)) {
        return arr.filter((x): x is string => typeof x === "string").slice(-MAX_HISTORY);
      }
    }
  } catch {
    /* noop */
  }
  return [];
}

function saveCommandHistory(h: string[]) {
  try {
    localStorage.setItem(CMD_HISTORY_KEY, JSON.stringify(h.slice(-MAX_HISTORY)));
  } catch {
    /* noop */
  }
}

const SUGGESTIONS: { label: string; text: string }[] = [
  { label: "技能库", text: "技能" },
  { label: "授权模板", text: "授权 GovTech" },
  { label: "装载报告技能", text: "技能 报告" },
  { label: "研究池", text: "列表 候选" },
  { label: "添加项目", text: "添加 program DemoApp 范围 *.demo.example 上限 3000 阶段 候选" },
];

function workbuddyEntry() {
  return mcpServers.find((s) => s.id === "workbuddy");
}

/* ── 组件 ─────────────────────────────────────────────────── */

export function ChatPanel({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const [input, setInput] = useState("");
  const [messages, setMessages] = useState<Msg[]>(loadHistory);
  const [cmdHistory, setCmdHistory] = useState<string[]>(loadCommandHistory);
  const histIdx = useRef<number | null>(null);
  const listRef = useRef<HTMLUListElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);

  /* 打开时聚焦输入框 */
  useEffect(() => {
    if (open) {
      inputRef.current?.focus();
    }
  }, [open]);

  /* Esc 关闭 + Ctrl/Meta+L 清空日志(保留欢迎语) + 点击外部关闭 */
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        onClose();
        return;
      }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "l") {
        e.preventDefault();
        clearLog();
      }
    };
    const onDown = (e: MouseEvent) => {
      if (panelRef.current && !panelRef.current.contains(e.target as Node)) onClose();
    };
    document.addEventListener("keydown", onKey);
    document.addEventListener("mousedown", onDown);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("mousedown", onDown);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, onClose]);

  /* Ctrl/Meta+L:清空日志流,保留欢迎语 */
  const clearLog = () => {
    const welcome = buildWelcome();
    setMessages([welcome]);
    try {
      localStorage.setItem(CHAT_KEY, JSON.stringify([welcome]));
    } catch {
      /* noop */
    }
  };

  /* ↑/↓ 历史回溯(LIFO);到顶后清空输入框 */
  const recallHistory = (dir: -1 | 1) => {
    if (cmdHistory.length === 0) return;
    let idx = histIdx.current;
    if (idx === null) {
      idx = dir === -1 ? cmdHistory.length : -1;
    }
    const next = idx + dir;
    if (next < 0 || next >= cmdHistory.length) {
      histIdx.current = null;
      setInput("");
      return;
    }
    histIdx.current = next;
    setInput(cmdHistory[next]);
  };

  const push = (m: Msg) =>
    setMessages((prev) => {
      const next = [...prev, m].slice(-MAX_MSGS);
      try {
        localStorage.setItem(CHAT_KEY, JSON.stringify(next));
      } catch {
        /* noop */
      }
      return next;
    });

  const send = (raw?: string) => {
    const text = (raw ?? input).trim();
    if (!text) return;
    setInput("");
    histIdx.current = null;
    /* 记录命令历史:去重(保留最近一次),上限 MAX_HISTORY */
    setCmdHistory((prev) => {
      const next = [text, ...prev.filter((h) => h !== text)].slice(0, MAX_HISTORY);
      saveCommandHistory(next);
      return next;
    });
    push({ id: newId(), role: "user", text });

    /* workbuddy 命中:附注册状态卡 */
    if (/workbuddy/i.test(text)) {
      const wb = workbuddyEntry();
      push({
        id: newId(),
        role: "assistant",
        text: wb
          ? `workbuddy-bridge · ${wb.status} — ${wb.role}\n${wb.capabilities[1] ?? wb.capabilities.join(" · ")}`
          : "workbuddy 未注册。",
        kind: "workbuddy",
      });
      // 仍尝试本地命令,workbuddy 关键词不会被解析为命令
    }

    const result = parseCommand(text, getPrograms());
    if (result.kind === "unknown" || result.kind === "help") {
      push({ id: newId(), role: "assistant", text: result.message, kind: "text" });
      return;
    }
    if (result.kind === "add" || result.kind === "edit") {
      push({
        id: newId(),
        role: "assistant",
        text: result.message,
        kind: result.kind === "add" ? "preview-add" : "preview-edit",
        result,
      });
      return;
    }
    if (result.kind === "skill") {
      push({
        id: newId(),
        role: "assistant",
        text: result.message,
        kind: result.action === "list" ? "skill-list" : "skill-load",
        result,
      });
      return;
    }
    if (result.kind === "authorization") {
      push({ id: newId(), role: "assistant", text: result.message, kind: "authorization", result });
      return;
    }
    // view / list
    const lines = [result.message, ...result.matches.map((p) => "  " + fmtLine(p))];
    push({ id: newId(), role: "assistant", text: lines.join("\n"), kind: "text" });
  };

  const confirmAdd = (msgId: string, draft: ProgramDraft) => {
    const p = addProgram(draft);
    setMessages((prev) =>
      prev.map((m) =>
        m.id === msgId
          ? { ...m, kind: "text", text: `${p.id} ${p.name} 已入库 · ${STAGE_LABEL[p.stage]}` }
          : m,
      ),
    );
  };

  const confirmEdit = (msgId: string, cmd: Extract<ChatCommand, { kind: "edit" }>) => {
    const updated = updateProgram(cmd.targetId, cmd.patch);
    setMessages((prev) =>
      prev.map((m) =>
        m.id === msgId
          ? {
              ...m,
              kind: "text",
              text: updated
                ? `${updated.id} ${updated.name} 已更新(${cmd.field}: ${cmd.value})`
                : "未找到对应程序,修改失败。",
            }
          : m,
      ),
    );
  };

  const confirmCancel = (msgId: string) => {
    setMessages((prev) =>
      prev.map((m) =>
        m.id === msgId ? { ...m, kind: "text", text: "已取消本次操作。" } : m,
      ),
    );
  };

  if (!open) return null;

  return (
    <div
      ref={panelRef}
      role="dialog"
      aria-modal="false"
      aria-label="研究员助手"
      className="absolute right-2 top-12 z-50 flex w-[380px] max-w-[calc(100vw-24px)] flex-col overflow-hidden rounded-lg border border-border bg-surface/95 shadow-[0_20px_50px_-20px_rgba(0,0,0,0.8)] backdrop-blur-md transition-opacity duration-150 ease-out"
    >
      {/* header */}
      <div className="flex items-center gap-2 border-b border-border bg-surface-2/60 px-3 py-2.5">
        <MessageSquare className="size-3.5 text-primary" aria-hidden />
        <h2 className="text-[11px] font-semibold uppercase tracking-widest text-foreground">
          研究员助手
        </h2>
        <span className="ml-auto flex items-center gap-2 text-[10px]">
          <span className="flex items-center gap-1.5 text-accent">
            <span className="size-1.5 rounded-full bg-accent live-dot" />
            local-commands
          </span>
          {workbuddyEntry()?.status === "online" && (
            <span className="flex items-center gap-1.5 text-sev-info">
              <span className="size-1.5 rounded-full bg-sev-info" />
              workbuddy-bridge
            </span>
          )}
        </span>
        <button
          type="button"
          onClick={onClose}
          aria-label="关闭聊天"
          className="rounded-sm p-1 text-muted transition-colors duration-150 hover:bg-surface-2 hover:text-foreground focus-visible:outline focus-visible:outline-2 focus-visible:outline-ring"
        >
          <X className="size-3.5" aria-hidden />
        </button>
      </div>

      {/* messages */}
      <ul
        ref={listRef}
        className="h-[320px] space-y-2 overflow-y-auto px-3 py-3 text-[12px] leading-relaxed"
        aria-live="polite"
        aria-label="对话记录"
      >
        {messages.map((m) => (
          <li key={m.id} className={m.role === "user" ? "text-right" : ""}>
            {m.role === "user" ? (
              <span className="inline-block max-w-[85%] rounded-md bg-primary/15 px-2.5 py-1.5 text-left text-primary/90">
                {m.text}
              </span>
            ) : m.kind === "preview-add" || m.kind === "preview-edit" ? (
              <div className="rounded-md border border-warning/40 bg-warning/10 p-2.5">
                <p className="whitespace-pre-wrap text-foreground/85">{m.text}</p>
                {m.result && m.result.kind === "add" && (
                  <DraftPreview draft={m.result.draft} />
                )}
                {m.result && m.result.kind === "edit" && (
                  <p className="mt-1.5 text-[11px] text-warning">
                    字段: {m.result.field} → {m.result.value}
                  </p>
                )}
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {m.kind === "preview-add" && m.result?.kind === "add" && (
                    <button
                      type="button"
                      onClick={() => {
                        const r = m.result;
                        if (r?.kind === "add") confirmAdd(m.id, r.draft);
                      }}
                      className="inline-flex items-center gap-1 rounded-sm border border-accent/50 bg-accent/15 px-2 py-1 text-[11px] font-semibold text-accent transition-all duration-150 ease-out hover:bg-accent/25 focus-visible:outline focus-visible:outline-2 focus-visible:outline-ring active:scale-[0.97]"
                    >
                      <Check className="size-3" aria-hidden />
                      确认入库
                    </button>
                  )}
                  {m.kind === "preview-edit" && m.result?.kind === "edit" && (
                    <button
                      type="button"
                      onClick={() => {
                        const r = m.result;
                        if (r?.kind === "edit") confirmEdit(m.id, r);
                      }}
                      className="inline-flex items-center gap-1 rounded-sm border border-accent/50 bg-accent/15 px-2 py-1 text-[11px] font-semibold text-accent transition-all duration-150 ease-out hover:bg-accent/25 focus-visible:outline focus-visible:outline-2 focus-visible:outline-ring active:scale-[0.97]"
                    >
                      <Check className="size-3" aria-hidden />
                      确认修改
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => confirmCancel(m.id)}
                    className="rounded-sm border border-border px-2 py-1 text-[11px] text-muted transition-colors duration-150 hover:text-foreground focus-visible:outline focus-visible:outline-2 focus-visible:outline-ring"
                  >
                    取消
                  </button>
                </div>
              </div>
            ) : m.kind === "skill-list" ? (
              <SkillListCard />
            ) : m.kind === "skill-load" ? (
              <SkillLoadCard
                skill={m.result?.kind === "skill" ? m.result.skill : undefined}
                message={m.text}
              />
            ) : m.kind === "authorization" ? (
              <AuthorizationCard
                text={m.result?.kind === "authorization" ? m.result.text : ""}
                program={m.result?.kind === "authorization" ? m.result.program : undefined}
                message={m.text}
              />
            ) : m.kind === "workbuddy" ? (
              <div className="text-left">
                <div className="mb-1 flex items-center gap-1.5 text-[10px] uppercase tracking-widest text-muted">
                  <Bot className="size-3 text-accent" aria-hidden />
                  MCP 注册
                </div>
                <div className="rounded-md border border-border bg-surface-2/50 p-2.5">
                  <p className="font-semibold text-foreground">
                    workbuddy-bridge
                    <span className="ml-2 rounded-sm border border-accent/40 bg-accent/10 px-1.5 py-0.5 text-[10px] text-accent">
                      online
                    </span>
                  </p>
                  <p className="mt-1 whitespace-pre-wrap text-[11px] text-muted">{m.text}</p>
                </div>
              </div>
            ) : (
              <div className="text-left">
                <Bot className="size-3 inline text-primary" aria-hidden />
                <span className="ml-1 whitespace-pre-wrap break-words text-foreground/85">
                  {m.text}
                </span>
              </div>
            )}
          </li>
        ))}
      </ul>

      {/* suggestions */}
      <div className="flex gap-1.5 overflow-x-auto border-t border-border px-3 pt-2 [scrollbar-width:none]">
        {SUGGESTIONS.map((s) => (
          <button
            key={s.text}
            type="button"
            onClick={() => send(s.text)}
            className="shrink-0 rounded-full border border-border px-2 py-0.5 text-[10px] text-muted transition-colors duration-150 hover:border-primary/40 hover:text-primary focus-visible:outline focus-visible:outline-2 focus-visible:outline-ring"
          >
            {s.label}
          </button>
        ))}
      </div>

      {/* input */}
      <div className="flex items-center gap-2 p-3">
        <input
          ref={inputRef}
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => {
            if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "l") {
              e.preventDefault();
              clearLog();
              return;
            }
            if (e.key === "ArrowUp") {
              e.preventDefault();
              recallHistory(-1);
              return;
            }
            if (e.key === "ArrowDown") {
              e.preventDefault();
              recallHistory(1);
              return;
            }
            if (e.key === "Enter") send();
          }}
          placeholder="输入命令,Enter 发送…"
          aria-label="聊天输入"
          className="min-w-0 flex-1 rounded-md border border-border bg-surface-2/60 px-2.5 py-2 text-[12px] text-foreground placeholder:text-muted/70 focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/30"
        />
        <button
          type="button"
          onClick={() => send()}
          aria-label="发送"
          className="rounded-md border border-primary/50 bg-primary/10 p-2 text-primary transition-all duration-150 ease-out hover:bg-primary/20 focus-visible:outline focus-visible:outline-2 focus-visible:outline-ring active:scale-[0.97]"
        >
          <Send className="size-3.5" aria-hidden />
        </button>
      </div>
    </div>
  );
}

function DraftPreview({ draft }: { draft: ProgramDraft }) {
  const scopes = draft.scopes ?? [];
  return (
    <dl className="mt-2 space-y-1 rounded-sm border border-border/70 bg-surface/40 p-2 text-[11px]">
      <Row k="名称" v={draft.name ?? "—"} />
      <Row k="来源" v={draft.source ?? "平台官方"} />
      <Row k="阶段" v={draft.stage ? STAGE_LABEL[draft.stage] : "候选(默认)"} />
      <Row k="scopes" v={scopes.length ? scopes.join(", ") : "—"} />
      {draft.maxBounty != null && <Row k="上限" v={`$${draft.maxBounty}`} />}
      {draft.publicReports != null && <Row k="公开报告" v={`${draft.publicReports} 条`} />}
      {draft.environment && <Row k="环境" v={draft.environment} />}
    </dl>
  );
}

function Row({ k, v }: { k: string; v: string }) {
  return (
    <div className="flex gap-2">
      <dt className="w-16 shrink-0 text-muted">{k}</dt>
      <dd className="min-w-0 break-words text-foreground/85">{v}</dd>
    </div>
  );
}

function fmtLine(p: BountyProgram): string {
  return `${p.id} ${p.name} · ${STAGE_LABEL[p.stage]} · ${p.scopeCount} scopes · 竞争${
    p.publicReports > 100 ? "高" : p.publicReports > 20 ? "中" : "低"
  }`;
}

/* ═══ 复制助手(带降级) ═══════════════════════════════════════ */

async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    try {
      const ta = document.createElement("textarea");
      ta.value = text;
      ta.style.position = "fixed";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.select();
      document.execCommand("copy");
      ta.remove();
      return true;
    } catch {
      return false;
    }
  }
}

function CopyButton({ text, label = "复制" }: { text: string; label?: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <button
      type="button"
      onClick={async () => {
        if (await copyText(text)) {
          setCopied(true);
          setTimeout(() => setCopied(false), 1600);
        }
      }}
      className={`inline-flex items-center gap-1 rounded-sm border px-2 py-1 text-[11px] font-semibold transition-all duration-150 ease-out focus-visible:outline focus-visible:outline-2 focus-visible:outline-ring active:scale-[0.97] ${
        copied
          ? "border-accent/50 bg-accent/15 text-accent"
          : "border-primary/50 bg-primary/10 text-primary hover:bg-primary/20"
      }`}
    >
      <ClipboardCopy className="size-3" aria-hidden />
      {copied ? "已复制" : label}
    </button>
  );
}

/* ═══ Skill Pak 列表卡片 ═════════════════════════════════════ */

const riskTone: Record<string, string> = {
  green: "text-sev-info border-sev-info/40 bg-sev-info/10",
  orange: "text-warning border-warning/40 bg-warning/10",
  red: "text-destructive border-destructive/40 bg-destructive/10",
};

function SkillListCard() {
  return (
    <div className="space-y-1.5 text-left">
      <p className="mb-1 flex items-center gap-1.5 text-[10px] uppercase tracking-widest text-muted">
        <ShieldCheck className="size-3 text-accent" aria-hidden />
        SRC 狩猎六步 · Skill Paks
      </p>
      {[1, 2, 3, 4, 5, 6].map((phase) => {
        const skill = SKILLS.find((s) => s.phase === phase);
        if (!skill) return null;
        return (
          <div
            key={skill.id}
            className="rounded-md border border-border bg-surface-2/50 p-2"
          >
            <div className="flex items-center gap-1.5">
              <span className="grid size-4.5 shrink-0 place-items-center rounded-sm border border-primary/40 bg-primary/10 text-[10px] font-bold text-primary">
                {phase}
              </span>
              <span className="text-[11px] font-semibold text-foreground">{skill.name}</span>
              <span className="text-[10px] text-muted">/ {skill.en}</span>
              <span
                className={`ml-auto rounded-sm border px-1.5 py-0.5 text-[9px] font-semibold ${riskTone[skill.risk]}`}
              >
                {RISK_LABEL[skill.risk]}
              </span>
            </div>
            <p className="mt-1 text-[10.5px] leading-relaxed text-muted">{skill.description}</p>
            <div className="mt-1.5 flex flex-wrap gap-1.5">
              <CopyButton text={skill.prompt} label={`复制 ${skill.name} 提示词`} />
            </div>
          </div>
        );
      })}
    </div>
  );
}

/* ═══ Skill Pak 装载卡片 ═════════════════════════════════════ */

function SkillLoadCard({ skill, message }: { skill?: SkillPak; message: string }) {
  if (!skill) return <p className="text-left text-foreground/85">{message}</p>;
  return (
    <div className="text-left">
      <div className="mb-1 flex items-center gap-1.5 text-[10px] uppercase tracking-widest text-muted">
        <ShieldCheck className="size-3 text-accent" aria-hidden />
        Skill Pak {skill.phase}/6 · {PHASE_LABEL[skill.phase]}
      </div>
      <div className="rounded-md border border-border bg-surface-2/50 p-2.5">
        <div className="flex items-center gap-1.5">
          <p className="text-[11px] font-semibold text-foreground">{skill.name}</p>
          <span
            className={`rounded-sm border px-1.5 py-0.5 text-[9px] font-semibold ${riskTone[skill.risk]}`}
          >
            {RISK_LABEL[skill.risk]}
          </span>
          {skill.approvalRequired && (
            <span className="rounded-sm border border-warning/40 bg-warning/10 px-1.5 py-0.5 text-[9px] font-semibold text-warning">
              需人工审批
            </span>
          )}
          {skill.evidenceRequired && (
            <span className="rounded-sm border border-sev-info/40 bg-sev-info/10 px-1.5 py-0.5 text-[9px] font-semibold text-sev-info">
              需证据留档
            </span>
          )}
        </div>
        <p className="mt-1 text-[10.5px] leading-relaxed text-muted">{skill.description}</p>
        <pre className="mt-2 max-h-56 overflow-auto whitespace-pre-wrap break-words rounded-sm border border-border/70 bg-black/50 p-2 font-mono text-[10px] leading-relaxed text-foreground/80">
          {skill.prompt}
        </pre>
        <div className="mt-2">
          <CopyButton text={skill.prompt} label={`复制完整提示词 (${skill.name})`} />
        </div>
      </div>
    </div>
  );
}

/* ═══ Authorization 授权证书卡片 ═════════════════════════════ */

function AuthorizationCard({
  text,
  program,
  message,
}: {
  text: string;
  program?: BountyProgram;
  message: string;
}) {
  return (
    <div className="text-left">
      <div className="mb-1 flex items-center gap-1.5 text-[10px] uppercase tracking-widest text-muted">
        <ShieldCheck className="size-3 text-accent" aria-hidden />
        authorization.txt · 授权证书(人工复核后使用)
      </div>
      <div className="rounded-md border border-warning/40 bg-warning/5 p-2.5">
        <p className="text-[10.5px] leading-relaxed text-foreground/85">{message}</p>
        {program && (
          <p className="mt-1 text-[10.5px] text-muted">
            绑定: {program.id} {program.name} · {STAGE_LABEL[program.stage]} · {program.scopeCount} scopes ·{" "}
            {program.rules.length > 0 ? `${program.rules.length} 条规则` : "无规则"}
          </p>
        )}
        <pre className="mt-2 max-h-56 overflow-auto whitespace-pre-wrap break-words rounded-sm border border-border/70 bg-black/50 p-2 font-mono text-[10px] leading-relaxed text-foreground/80">
          {text}
        </pre>
        <div className="mt-2">
          <CopyButton text={text} label="复制 authorization.txt" />
        </div>
      </div>
    </div>
  );
}