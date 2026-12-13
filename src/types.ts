export type StageStatus = "done" | "running" | "queued" | "idle" | "blocked";

export interface ReconStage {
  id: string;
  name: string;
  tools: string[];
  status: StageStatus;
  progress: number; // 0-100
  detail: string;
  output: string;
  eta: string;
}

export type Severity = "critical" | "high" | "medium" | "low" | "info";

/** finding-validation skill 的 4 类验证结论(Immunefi Composer 引用) */
export type ValidationVerdict =
  | "CONFIRMED"
  | "PARTIALLY CONFIRMED"
  | "NOT REPRODUCIBLE"
  | "FALSE POSITIVE";

export type FindingStatus =
  | "new"
  | "verified"
  | "triaged"
  | "isolated"
  | "false-positive"
  | "fixed";

export interface Finding {
  id: string;
  title: string;
  asset: string;
  severity: Severity;
  confidence: number; // 0-100
  cve?: string;
  tool: string;
  status: FindingStatus;
  evidence: string;
  remediation?: string; // 修复建议(报告用)
  verdict?: ValidationVerdict; // finding-validation 结论
  validatedAt?: string; // 验证日期(YYYY-MM-DD)
  updatedAt: string;
}

export interface ApprovalRequest {
  id: string;
  operation: string;
  action: string;
  target: string;
  tool: string;
  risk: "high" | "medium" | "low";
  inScope: boolean;
  rateLimit: string;
  reason: string;
  requestedAt: string;
  status: "pending" | "approved" | "denied";
  decidedBy?: string;
}

export type ServerStatus = "online" | "degraded" | "offline" | "idle";

export interface McpServer {
  id: string;
  name: string;
  role: string;
  transport: string;
  endpoint: string;
  status: ServerStatus;
  tools: number;
  sandboxed: boolean;
  approvalGated: boolean;
  requiresApproval: boolean;
  version: string;
  capabilities: string[];
}

export type LogLevel = "info" | "ok" | "warn" | "error" | "agent";

export interface LogEntry {
  id: number;
  t: string;
  level: LogLevel;
  from: string;
  msg: string;
}

export interface FixPr {
  id: string;
  repo: string;
  branch: string;
  findings: number;
  status: "open" | "review" | "merged";
  author: string;
  changedFiles: number;
  createdAt: string;
}

export interface SbomReport {
  id: string;
  scope: string;
  format: string;
  dependencies: number;
  vulnerable: number;
  licenses: string[];
  createdAt: string;
}

export type ViewId =
  | "overview"
  | "programs"
  | "recon"
  | "findings"
  | "approvals"
  | "registry"
  | "reports";