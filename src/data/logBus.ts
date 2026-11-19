import type { LogEntry, LogLevel } from "../types";

let id = 500; // 与 LiveLog 自增 id(1..n) 错开,避免 key 冲突
const listeners = new Set<(e: LogEntry) => void>();

/** 推一条日志到 LiveLog 总线(不持久化)。 */
export function pushLog(
  msg: string,
  level: LogLevel = "info",
  from = "research-pool",
): LogEntry {
  id += 1;
  const d = new Date();
  const entry: LogEntry = {
    id,
    t:
      d.toLocaleTimeString("zh-CN", { hour12: false }) +
      "." +
      String(d.getMilliseconds()).padStart(3, "0"),
    level,
    from,
    msg,
  };
  listeners.forEach((l) => l(entry));
  return entry;
}

export function subscribeLog(cb: (e: LogEntry) => void): () => void {
  listeners.add(cb);
  return () => listeners.delete(cb);
}