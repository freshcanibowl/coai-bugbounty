import { useMemo, useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  ClipboardCopy,
  Download,
  FileText,
  KeyRound,
  Link2,
  ShieldCheck,
  XCircle,
} from "lucide-react";
import type { BountyProgram } from "../../data/programs";
import { buildYwhReport, reportKey, triageReport } from "../../data/ywh-report";
import type { Finding } from "../../types";

/* ════════════════════════════════════════════════════════════════
   YWH 报告页 · 从发现一键生成(报告键 RPT-…)
   Markdown 语法遵循 kb/markdown-syntax.md(附件 YWH-Rn / {YWH-Rn})
   结构遵循 kb/ywh-report-structure.md 七段;预检遵循 kb/triage-checklist.md
   ════════════════════════════════════════════════════════════════ */

export function YwhReportPage({
  finding,
  program,
  onClose,
}: {
  finding: Finding;
  program?: BountyProgram;
  onClose: () => void;
}) {
  const key = reportKey(finding, program);
  const [attachments, setAttachments] = useState<string[]>(["YWH-R1", "YWH-R2"]);
  const [newAtt, setNewAtt] = useState("");

  const body = useMemo(
    () => buildYwhReport({ finding, program, attachments }),
    [finding, program, attachments],
  );
  const verdict = useMemo(() => triageReport(body, finding, program), [body, finding, program]);

  const verdictTone =
    verdict.verdict === "READY TO SUBMIT"
      ? { cls: "border-accent/50 bg-accent/10 text-accent", icon: CheckCircle2 }
      : verdict.verdict === "NEEDS FIXES"
        ? { cls: "border-warning/50 bg-warning/10 text-warning", icon: AlertTriangle }
        : { cls: "border-destructive/50 bg-destructive/10 text-destructive", icon: XCircle };

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(body);
    } catch {
      const ta = document.createElement("textarea");
      ta.value = body;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand("copy");
      ta.remove();
    }
  };

  const download = () => {
    const blob = new Blob([body], { type: "text/markdown;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${key}.md`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-background/95 p-3 backdrop-blur-sm sm:p-6">
      <div className="mx-auto max-w-4xl space-y-4">
        {/* header: 报告键 */}
        <div className="flex flex-wrap items-center gap-3 rounded-lg border border-border bg-surface p-4">
          <div className="grid size-10 place-items-center rounded-md border border-accent/50 bg-accent/10">
            <KeyRound className="size-5 text-accent" aria-hidden />
          </div>
          <div className="min-w-0">
            <p className="font-mono text-lg font-bold tracking-wide text-foreground">{key}</p>
            <p className="text-[11px] text-muted">
              {program ? `${program.id} ${program.name}` : "未关联程序"} · 资产 {finding.asset} ·{" "}
              {finding.severity.toUpperCase()}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="ml-auto rounded-md border border-border px-3 py-1.5 text-xs text-muted transition-colors duration-150 hover:text-foreground focus-visible:outline focus-visible:outline-2 focus-visible:outline-ring"
          >
            关闭返回
          </button>
        </div>

        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          {/* ── 左: 编辑区 ── */}
          <div className="space-y-4">
            {/* 附件引用管理 */}
            <div className="rounded-lg border border-border bg-surface p-3">
              <p className="mb-2 flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-widest text-foreground">
                <Link2 className="size-3.5 text-primary" aria-hidden />
                附件引用(kb/markdown-syntax: YWH-Rn 链接 · {"{YWH-Rn}"} 图片内嵌)
              </p>
              <div className="flex flex-wrap gap-1.5">
                {attachments.map((a, i) => (
                  <span
                    key={`${a}-${i}`}
                    className="inline-flex items-center gap-1 rounded-sm border border-primary/40 bg-primary/10 px-2 py-0.5 font-mono text-[11px] text-primary"
                  >
                    {a}
                    <button
                      type="button"
                      aria-label={`移除 ${a}`}
                      onClick={() => setAttachments((prev) => prev.filter((_, j) => j !== i))}
                      className="text-muted hover:text-destructive"
                    >
                      ×
                    </button>
                  </span>
                ))}
              </div>
              <div className="mt-2 flex gap-1.5">
                <input
                  value={newAtt}
                  onChange={(e) => setNewAtt(e.target.value)}
                  placeholder="YWH-R3"
                  aria-label="新增附件引用 ID"
                  className="w-32 rounded-md border border-border bg-surface-2/60 px-2 py-1 font-mono text-[11px] text-foreground"
                />
                <button
                  type="button"
                  onClick={() => {
                    const v = newAtt.trim().toUpperCase();
                    if (/^YWH-R\d+$/.test(v) && !attachments.includes(v)) {
                      setAttachments((prev) => [...prev, v].sort());
                    }
                    setNewAtt("");
                  }}
                  className="rounded-md border border-primary/50 bg-primary/10 px-2 py-1 text-[11px] font-semibold text-primary hover:bg-primary/20"
                >
                  添加
                </button>
              </div>
              <p className="mt-2 text-[10px] leading-relaxed text-muted">
                先在 YesWeHack 平台上传附件取得引用 ID,再在此登记;正文已按语法引用。
              </p>
            </div>

            {/* 预检判定 */}
            <div className="rounded-lg border border-border bg-surface p-3">
              <div
                className={`flex items-center gap-2 rounded-md border px-3 py-2 text-sm font-bold ${verdictTone.cls}`}
              >
                <verdictTone.icon className="size-4" aria-hidden />
                {verdict.verdict}
              </div>
              <div className="mt-3 space-y-2 text-[11px]">
                {(["critical", "major", "minor"] as const).map((lvl) =>
                  verdict[lvl].map((it, i) => (
                    <div
                      key={`${lvl}-${i}`}
                      className={`rounded-md border px-2.5 py-1.5 ${
                        lvl === "critical"
                          ? "border-destructive/40 bg-destructive/5"
                          : lvl === "major"
                            ? "border-warning/40 bg-warning/5"
                            : "border-border bg-surface-2/40"
                      }`}
                    >
                      <p
                        className={`font-semibold ${
                          lvl === "critical"
                            ? "text-destructive"
                            : lvl === "major"
                              ? "text-warning"
                              : "text-muted"
                        }`}
                      >
                        {lvl.toUpperCase()} · {it.issue}
                      </p>
                      <p className="mt-0.5 text-muted">→ {it.fix}</p>
                    </div>
                  )),
                )}
                {verdict.good.length > 0 && (
                  <div className="rounded-md border border-accent/30 bg-accent/5 px-2.5 py-1.5 text-accent">
                    通过: {verdict.good.join(" · ")}
                  </div>
                )}
              </div>
            </div>

            {/* 导出 */}
            <div className="flex flex-wrap gap-2 rounded-lg border border-border bg-surface p-3">
              <button
                type="button"
                onClick={copy}
                className="inline-flex items-center gap-1.5 rounded-md border border-primary/50 bg-primary/10 px-3 py-1.5 text-xs font-semibold text-primary hover:bg-primary/20"
              >
                <ClipboardCopy className="size-3.5" aria-hidden /> 复制 Markdown
              </button>
              <button
                type="button"
                onClick={download}
                className="inline-flex items-center gap-1.5 rounded-md border border-accent/50 bg-accent/10 px-3 py-1.5 text-xs font-semibold text-accent hover:bg-accent/20"
              >
                <Download className="size-3.5" aria-hidden /> 下载 {key}.md
              </button>
              <p className="mt-1 flex w-full items-center gap-1.5 text-[10px] text-muted">
                <ShieldCheck className="size-3 text-accent" aria-hidden />
                平台表单字段(Title/Asset/CVSS 3.1 Base)见正文顶部注释;Environmental 留空。
              </p>
            </div>
          </div>

          {/* ── 右: Markdown 预览 ── */}
          <div className="rounded-lg border border-border bg-surface">
            <div className="flex items-center gap-2 border-b border-border px-3 py-2">
              <FileText className="size-3.5 text-primary" aria-hidden />
              <span className="text-[11px] font-semibold uppercase tracking-widest text-foreground">
                Markdown 预览(YWH 七段结构)
              </span>
            </div>
            <pre className="max-h-[60vh] overflow-auto whitespace-pre-wrap break-words p-3 font-mono text-[11px] leading-relaxed text-foreground/80">
              {body}
            </pre>
          </div>
        </div>
      </div>
    </div>
  );
}
