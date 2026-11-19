import { FileCode2, GitPullRequest, PackageSearch } from "lucide-react";
import { fixPrs, sbomReports } from "../../data/mock";
import type { FixPr } from "../../types";
import { Card, SectionTitle } from "../ui";
import { ReportComposer } from "./ReportComposer";

const prStatusClass: Record<FixPr["status"], string> = {
  open: "border-sev-info/40 bg-sev-info/10 text-sev-info",
  review: "border-warning/40 bg-warning/10 text-warning",
  merged: "border-accent/40 bg-accent/10 text-accent",
};

const prStatusLabel: Record<FixPr["status"], string> = {
  open: "OPEN 待审",
  review: "REVIEW 评审中",
  merged: "MERGED 已合并",
};

export function ReportsSection() {
  return (
    <Card>
      <SectionTitle
        icon={GitPullRequest}
        title="报告闭环"
        meta={`${fixPrs.length} PRs · ${sbomReports.length} SBOMs`}
      />

      {/* 提交报告生成器(预签合规) */}
      <ReportComposer />

      {/* Fix PRs */}
      <h3 className="mb-2 flex items-center gap-2 text-[11px] font-semibold uppercase tracking-widest text-foreground">
        <GitPullRequest className="size-3.5 text-primary" aria-hidden />
        修复 PR
      </h3>
      <ul className="space-y-2">
        {fixPrs.map((pr) => (
          <li
            key={pr.id}
            className="rounded-lg border border-border bg-surface-2/50 p-3 transition-colors duration-150 hover:border-primary/30"
          >
            <div className="flex items-center gap-2">
              <span className="text-[12px] font-bold text-foreground">{pr.id}</span>
              <span
                className={`rounded-sm border px-1.5 py-0.5 text-[10px] font-semibold ${prStatusClass[pr.status]}`}
              >
                {prStatusLabel[pr.status]}
              </span>
              <span className="ml-auto shrink-0 text-[10px] text-muted">{pr.createdAt}</span>
            </div>
            <p className="mt-1.5 truncate text-[12px] text-foreground">{pr.repo}</p>
            <p className="mt-0.5 truncate font-mono text-[10px] text-primary">{pr.branch}</p>
            <p className="mt-1.5 text-[10px] text-muted">
              {pr.author} · {pr.changedFiles} files · {pr.findings} finding
              {pr.findings > 1 ? "s" : ""}
            </p>
          </li>
        ))}
      </ul>

      {/* SBOM */}
      <h3 className="mb-2 mt-5 flex items-center gap-2 text-[11px] font-semibold uppercase tracking-widest text-foreground">
        <PackageSearch className="size-3.5 text-primary" aria-hidden />
        供应链 SBOM
      </h3>
      <ul className="space-y-2">
        {sbomReports.map((sb) => (
          <li
            key={sb.id}
            className="rounded-lg border border-border bg-surface-2/50 p-3 transition-colors duration-150 hover:border-primary/30"
          >
            <div className="flex items-center gap-2">
              <FileCode2 className="size-3.5 shrink-0 text-sev-info" aria-hidden />
              <span className="text-[12px] font-bold text-foreground">{sb.id}</span>
              <span className="ml-auto shrink-0 text-[10px] text-muted">{sb.createdAt}</span>
            </div>
            <p className="mt-1 truncate text-[12px] text-foreground">{sb.scope}</p>
            <p className="mt-0.5 text-[10px] text-muted">
              {sb.format} · {sb.dependencies} deps
            </p>
            <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
              <span
                className={`rounded-sm border px-1.5 py-0.5 text-[10px] ${
                  sb.vulnerable > 0
                    ? "border-warning/40 bg-warning/10 text-warning"
                    : "border-accent/40 bg-accent/10 text-accent"
                }`}
              >
                {sb.vulnerable} 个已知漏洞
              </span>
              {sb.licenses.map((l) => (
                <span
                  key={l}
                  className="rounded-sm border border-border px-1.5 py-0.5 text-[10px] text-muted"
                >
                  {l}
                </span>
              ))}
            </div>
          </li>
        ))}
      </ul>
    </Card>
  );
}