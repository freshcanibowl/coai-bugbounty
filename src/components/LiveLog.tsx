import { useEffect, useRef, useState } from "react";
import { Terminal } from "lucide-react";
import type { LogEntry, LogLevel } from "../types";
import { LOG_LEVEL_CLASS } from "./ui";
import { subscribeLog } from "../data/logBus";

const POPULAR_MSGS: [LogLevel, string][] = [
  ["info", "recon.subfinder: 4 个被动源聚合完成, +12 子域"],
  ["ok", "graph.ingest: 96 条资产关系写入 Neo4j"],
  ["agent", "DeepAgents: 依据图谱选择 -> kawve.verify FND-2029"],
  ["info", "katana: /api/v2/orders?page=1 响应 200 (41ms)"],
  ["warn", "vulnark: 命中 Log4Shell 特征, 标记待复筛"],
  ["ok", "cve.enrich: FND-2031 关联 CVE-2016-4437 完成"],
  ["info", "ffuf: 发现 /actuator/env (200) admin.paycorp"],
  ["agent", "SkillLoader: 加载 redskill/business-logic v1.2"],
  ["warn", "rate-limit: turbo 触发全局桶 200/s, 自动降速"],
  ["error", "oast.timeout: 无带外回调, 低置信度丢弃"],
  ["ok", "scope.check: 目标 *.example.com 通过白名单"],
  ["info", "masscan: 主机 172.16.4.51 22/tcp open"],
];

function makeEntry(id: number): LogEntry {
  const [level, msg] = POPULAR_MSGS[Math.floor(Math.random() * POPULAR_MSGS.length)];
  const d = new Date();
  const t = d.toLocaleTimeString("zh-CN", { hour12: false }) + "." + String(d.getMilliseconds()).padStart(3, "0");
  return { id, t, level, from: level === "agent" ? "joysafeter" : "pipeline", msg };
}

const INITIAL: LogEntry[] = [
  { id: 1, t: "09:41:12.004", level: "ok", from: "joysafeter", msg: "MCP registry: 10 servers discovered, 8 reachable" },
  { id: 2, t: "09:41:13.118", level: "info", from: "pipeline", msg: "recon.start scope=paycorp.example com deepAgents=true" },
  { id: 3, t: "09:41:15.220", level: "ok", from: "pipeline", msg: "subfinder: 142 root domains enumerated" },
];

export function LiveLog({ max = 40 }: { max?: number }) {
  const [entries, setEntries] = useState<LogEntry[]>(INITIAL);
  const countRef = useRef(INITIAL.length);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const t = setInterval(() => {
      countRef.current += 1;
      setEntries((prev) => [...prev.slice(-(max - 1)), makeEntry(countRef.current)]);
    }, 1400);
    return () => clearInterval(t);
  }, [max]);

  /* 订阅研究池/聊天等业务事件(阶段流转、新程序入库…) */
  useEffect(() => {
    return subscribeLog((entry) => {
      setEntries((prev) => [...prev.slice(-(max - 1)), entry]);
    });
  }, [max]);

  useEffect(() => {
    ref.current?.scrollTo({ top: ref.current.scrollHeight });
  }, [entries]);

  return (
    <div
      ref={ref}
      aria-live="polite"
      role="log"
      aria-label="实时调度日志"
      className="h-64 overflow-y-auto rounded-md border border-border bg-black/50 p-3 font-sans text-[11px] leading-relaxed"
    >
      {entries.map((e) => (
        <p key={`e-${e.id}`} className="flex gap-2 whitespace-pre-wrap break-words">
          <span className="shrink-0 text-muted/60 tabular-nums">{e.t}</span>
          <span className="shrink-0 text-sev-info/80">[{e.from}]</span>
          <span className={`${LOG_LEVEL_CLASS[e.level]} shrink-0`}>{e.level.toUpperCase()}</span>
          <span className="text-foreground/85">{e.msg}</span>
        </p>
      ))}
      <p className="caret text-accent">_</p>
    </div>
  );
}

export function LiveLogCard() {
  return (
    <div className="panel overflow-hidden">
      <div className="flex items-center gap-2 border-b border-border bg-surface-2/50 px-3 py-2">
        <Terminal className="size-3.5 text-accent" aria-hidden />
        <h2 className="text-[11px] font-semibold uppercase tracking-widest text-foreground">
          Live Agent Log
        </h2>
        <span className="ml-auto flex items-center gap-1.5 text-[10px] text-accent">
          <span className="size-1.5 rounded-full bg-accent live-dot" />
          streaming
        </span>
      </div>
      <div className="p-3">
        <LiveLog />
      </div>
    </div>
  );
}