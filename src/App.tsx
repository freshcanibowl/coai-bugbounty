import { useEffect, useRef, useState } from "react";
import {
  Bug,
  Play,
  Radar,
  ShieldCheck,
  Siren,
  TimerReset,
  Workflow,
} from "lucide-react";
import { Sidebar } from "./components/Sidebar";
import { TopBar } from "./components/TopBar";
import { LiveLogCard } from "./components/LiveLog";
import { Card, SectionTitle, StatCard } from "./components/ui";
import { PipelineSection } from "./components/sections/PipelineSection";
import { FindingsSection } from "./components/sections/FindingsSection";
import { ApprovalsSection } from "./components/sections/ApprovalsSection";
import { RegistrySection } from "./components/sections/RegistrySection";
import { ReportsSection } from "./components/sections/ReportsSection";
import { ProgramsSection } from "./components/sections/ProgramsSection";
import { requestNewProgram, requestReportPrefill } from "./data/programs";
import {
  approvals as initialApprovals,
  CAMPAIGN_ID,
  findings,
  mcpServers,
  reconStages,
  SCOPE,
} from "./data/mock";
import type { ApprovalRequest } from "./types";

const SECTION_IDS = [
  "overview",
  "programs",
  "pipeline",
  "findings",
  "approvals",
  "registry",
  "reports",
] as const;

export default function App() {
  const mainRef = useRef<HTMLElement>(null);
  const [approvals, setApprovals] = useState<ApprovalRequest[]>(initialApprovals);
  const [activeSection, setActiveSection] = useState<string>("overview");

  const pendingApprovals = approvals.filter((a) => a.status === "pending").length;
  const agentsOnline = mcpServers.filter((s) => s.status === "online").length;
  const runningStages = reconStages.filter((s) => s.status === "running").length;
  const openFindings = findings.filter(
    (f) =>
      f.status === "new" ||
      f.status === "triaged" ||
      f.status === "verified" ||
      f.status === "isolated",
  ).length;
  const criticalFindings = findings.filter((f) => f.severity === "critical").length;

  const decide = (id: string, status: "approved" | "denied") => {
    setApprovals((prev) =>
      prev.map((a) => (a.id === id ? { ...a, status, decidedBy: "ops-lead" } : a)),
    );
  };

  /* scroll-spy: highlight sidebar section as user scrolls */
  useEffect(() => {
    const root = mainRef.current;
    if (!root) return;
    const obs = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (e.isIntersecting) setActiveSection(e.target.id);
        }
      },
      { root, rootMargin: "0px 0px -72% 0px", threshold: 0 },
    );
    SECTION_IDS.forEach((id) => {
      const el = root.querySelector(`#${id}`);
      if (el) obs.observe(el);
    });
    return () => obs.disconnect();
  }, []);

  const navigate = (id: string) => {
    const el = document.getElementById(id);
    if (!el) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    el.scrollIntoView({ behavior: reduced ? "auto" : "smooth", block: "start" });
  };

  return (
    <div className="flex h-screen overflow-hidden bg-background">
      <Sidebar active={activeSection} onNavigate={navigate} pendingApprovals={pendingApprovals} />

      <div className="flex min-w-0 flex-1 flex-col">
        <TopBar
          pendingApprovals={pendingApprovals}
          agentsOnline={agentsOnline}
          runningStages={runningStages}
          onNewProgram={requestNewProgram}
        />

        <main ref={mainRef} className="flex-1 overflow-y-auto">
          <div className="bg-ops-grid mx-auto max-w-[1560px] space-y-4 p-3 sm:p-4 lg:p-5">
            {/* ── 1. 状态总览 ─────────────────────────────── */}
            <section id="overview" className="scroll-mt-3">
              <Card className="mb-4">
                <div className="flex flex-wrap items-center gap-3">
                  <div className="flex items-center gap-2.5">
                    <div className="grid size-9 place-items-center rounded-md border border-accent/50 bg-accent/10">
                      <Siren className="size-4.5 text-accent" aria-hidden />
                    </div>
                    <div>
                      <p className="text-sm font-bold tracking-wide text-foreground">
                        CoAi Agent
                        <span className="ml-2 rounded-sm border border-accent/40 bg-accent/10 px-1.5 py-0.5 text-[10px] font-semibold text-accent">
                          CAMPAIGN {CAMPAIGN_ID}
                        </span>
                      </p>
                      <p className="mt-0.5 max-w-xl truncate text-[11px] text-muted">{SCOPE}</p>
                      <p className="mt-0.5 text-[10px] text-muted/80">
                        所有者 Corwin Lim · 白帽技术专用 · 未授权禁止使用
                      </p>
                    </div>
                  </div>
                  <div className="ml-auto flex items-center gap-2">
                    <button
                      type="button"
                      className="inline-flex items-center gap-1.5 rounded-md border border-primary/50 bg-primary/10 px-3 py-1.5 text-xs font-semibold text-primary transition-all duration-150 ease-out hover:bg-primary/20 focus-visible:outline focus-visible:outline-2 focus-visible:outline-ring active:scale-[0.97]"
                    >
                      <Play className="size-3.5" aria-hidden />
                      启动新侦察
                    </button>
                  </div>
                </div>
              </Card>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
                <StatCard
                  icon={Workflow}
                  label="流水线进度"
                  value={`${Math.round(reconStages.reduce((a, s) => a + s.progress, 0) / reconStages.length)}%`}
                  delta={{ text: `${runningStages} 阶段运行中`, up: true }}
                  tone="good"
                />
                <StatCard
                  icon={Bug}
                  label="待处理漏洞"
                  value={String(openFindings)}
                  delta={{ text: `${criticalFindings} 个严重级`, up: true }}
                  tone="danger"
                />
                <StatCard
                  icon={ShieldCheck}
                  label="待审批操作"
                  value={String(pendingApprovals)}
                  delta={{ text: "Agent 请求执行", up: false }}
                  tone="warn"
                />
                <StatCard
                  icon={TimerReset}
                  label="在线 Agent"
                  value={String(agentsOnline)}
                  delta={{ text: `${mcpServers.length - agentsOnline} 个离线/降级`, up: true }}
                />
              </div>
            </section>

            {/* ── 2. 研究池(人在回路入口) ─────────────────── */}
            <section id="programs" className="scroll-mt-3">
              <ProgramsSection
                onRequestReport={(id) => {
                  requestReportPrefill(id);
                  navigate("reports");
                }}
              />
            </section>

            {/* ── 3. 流水线进度 + 实时日志 ─────────────────── */}
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
              <section id="pipeline" className="scroll-mt-3 lg:col-span-8">
                <PipelineSection />
              </section>
              <div className="lg:col-span-4">
                <LiveLogCard />
              </div>
            </div>

            {/* ── 4. 漏洞队列 + 审批中心 ───────────────────── */}
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
              <section id="findings" className="scroll-mt-3 lg:col-span-7">
                <FindingsSection />
              </section>
              <section id="approvals" className="scroll-mt-3 lg:col-span-5">
                <ApprovalsSection approvals={approvals} onDecide={decide} />
              </section>
            </div>

            {/* ── 5. 工具健康 + 报告闭环 ───────────────────── */}
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
              <section id="registry" className="scroll-mt-3 lg:col-span-6">
                <RegistrySection />
              </section>
              <section id="reports" className="scroll-mt-3 lg:col-span-6">
                <ReportsSection />
              </section>
            </div>
          </div>
        </main>
      </div>
    </div>
  );
}

export function DashboardSectionTitle(props: {
  icon: typeof Radar;
  title: string;
  meta?: string;
}) {
  return <SectionTitle {...props} />;
}
