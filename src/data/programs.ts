import { useSyncExternalStore } from "react";
import { pushLog } from "./logBus";

/* ════════════════════════════════════════════════════════════════
   研究池 · 数据访问层 (localFirst,后续切换 Supabase 只改此文件)
   localStorage["bbp.programs.v1"]
   ════════════════════════════════════════════════════════════════ */

export type ProgramStage =
  | "candidate" // 候选·待研究
  | "research" // 研究中(已做人工分析)
  | "approved" // 已过 scope 复核,可入网
  | "hunting" // 实测中
  | "reporting" // 撰写/已提交报告
  | "closed"; // 结案

export interface ReconRecord {
  module: string;
  ok: boolean;
  data: unknown;
  error: string | null;
}

export interface ReconRun {
  id: string;
  domain: string;
  programId: string;
  startedAt: string;
  finishedAt?: string;
  records: ReconRecord[];
}

export interface BountyProgram {
  id: string; // P-2026-001
  name: string;
  source: string; // HackerOne / Bugcrowd / 平台官方 / 自行发现
  url?: string;
  stage: ProgramStage;
  scopes: string[];
  scopeCount: number;
  /** 明确排除的目标(优先于 scopes) */
  outOfScope?: string[];
  /** 授权来源/证明(报告链接、邮件确认、平台项目页等) */
  authorizationProof?: string;
  maxBounty?: number; // USD
  minBounty?: number; // USD
  publicReports: number; // 竞争信号
  lastUpdate?: string; // ISO date
  environment?: "dedicated" | "staging" | "sandbox" | "production";
  userAgent?: string;
  rules: string[];
  notes: string;
  contacts?: string;
  tags: string[];
  createdAt: string;
  updatedAt: string;
}

/** 新增/聊天命令解析出的草稿(缺省字段由 addProgram 补齐) */
export type ProgramDraft = Partial<BountyProgram>;

const STORAGE_KEY = "bbp.programs.v1";

export const STAGES: { id: ProgramStage; label: string; short: string }[] = [
  { id: "candidate", label: "候选·待研究", short: "候选" },
  { id: "research", label: "研究中", short: "研究" },
  { id: "approved", label: "已批准", short: "批准" },
  { id: "hunting", label: "实测中", short: "实测" },
  { id: "reporting", label: "报告", short: "报告" },
  { id: "closed", label: "结案", short: "结案" },
];

export const STAGE_LABEL: Record<ProgramStage, string> = Object.fromEntries(
  STAGES.map((s) => [s.id, s.label]),
) as Record<ProgramStage, string>;

const SOURCES = ["HackerOne", "Bugcrowd", "平台官方", "自行发现"] as const;

/* ── 种子数据(首次启动写入) ─────────────────────────────────── */

function seed(): BountyProgram[] {
  const now = new Date().toISOString().slice(0, 10);
  return [
    {
      id: "P-2026-001",
      name: "Kiteworks",
      source: "HackerOne",
      url: "https://hackerone.com/kiteworks",
      stage: "research",
      scopes: [
        "*.kiteworks.com",
        "cdn.kiteworks.com",
        "access.kiteworks.com",
        "api.kiteworks.com",
        "support.kiteworks.com",
        "developer.kiteworks.com",
        "kb.kiteworks.com",
        "community.kiteworks.com",
        "status.kiteworks.com",
        "trust.kiteworks.com",
        "*.accelion.com",
        "efs.kiteworks.com",
      ],
      scopeCount: 12,
      maxBounty: 50000,
      minBounty: 200,
      publicReports: 65,
      lastUpdate: "2026-08-30",
      environment: "dedicated",
      userAgent: "kiteworks-bugbounty-research/1.0 (security researcher)",
      rules: [
        "禁止自动化扫描",
        "禁止拒绝服务攻击",
        "禁止账户接管/数据篡改",
        "限速 20 req/s",
        "必须使用官方 UA 头",
      ],
      notes:
        "官方提供专用环境;研究重点: EFS 电子邮件安全网关与 accelion 遗留面。双边护栏明确, IDOR 面大。",
      contacts: "security@kiteworks.example",
      tags: ["enterprise", "efs", "email"],
      createdAt: "2026-08-20",
      updatedAt: "2026-09-01",
    },
    {
      id: "P-2026-002",
      name: "3DS OUTSCALE",
      source: "平台官方",
      url: "https://www.outscale.com/en/bug-bounty",
      stage: "approved",
      scopes: [
        "*.outscale.com",
        "api-outscale.com",
        "cockpit.outscale.com",
        "fcu.outscale.com",
        "lbu.outscale.com",
        "osu.outscale.com",
        "eim.outscale.com",
        "directlink.outscale.com",
      ],
      scopeCount: 8,
      maxBounty: 500,
      minBounty: 100,
      publicReports: 5,
      lastUpdate: "2026-08-12",
      environment: "staging",
      userAgent: "Outscale-BugBounty/1.0",
      rules: [
        "禁止 DoS",
        "禁止越权访问其他客户账户",
        "仅通过官方认证入口测试",
      ],
      notes: "bounty 以 cloud credits 发放;官方 staging 环境,注册后可测。",
      contacts: "security@outscale.com",
      tags: ["cloud", "iaas", "eu"],
      createdAt: "2026-08-01",
      updatedAt: "2026-09-02",
    },
    {
      id: "P-2026-003",
      name: "Superbank",
      source: "自行发现",
      url: "https://superbank.example/bug-bounty",
      stage: "hunting",
      scopes: [
        "*.superbank.example",
        "api.superbank.example",
        "m.superbank.example",
        "id.superbank.example",
        "merchant.superbank.example",
        "kb.superbank.example",
      ],
      scopeCount: 6,
      maxBounty: 5000,
      minBounty: 150,
      publicReports: 119,
      lastUpdate: "2026-09-14",
      environment: "production",
      userAgent: "BB-Researcher-UAT/1.0",
      rules: [
        "测试账号仅限自建",
        "禁止 DoS / 社工",
        "仅覆盖公开暴露资产",
      ],
      notes: "119 条公开报告,竞争激烈;优先低垂的 IDOR / 越权。",
      tags: ["financial", "banking", "mobile"],
      createdAt: "2026-08-25",
      updatedAt: "2026-09-14",
    },
    {
      id: "P-2026-004",
      name: "ZECIBLE",
      source: "Bugcrowd",
      url: "https://bugcrowd.com/zecible",
      stage: "candidate",
      scopes: [
        "zecible.com",
        "www.zecible.com",
        "app.zecible.com",
        "api.zecible.com",
        "m.zecible.com",
        "cdn.zecible.com",
        "merchant.zecible.com",
        "b2b.zecible.com",
        "checkout.zecible.com",
        "payment.zecible.com",
        "wallet.zecible.com",
        "support.zecible.com",
        "status.zecible.com",
        "docs.zecible.com",
        "demo.zecible.com",
        "api-payment.zecible.com",
        "careers.zecible.com",
      ],
      scopeCount: 17,
      maxBounty: 2000,
      minBounty: 100,
      publicReports: 186,
      lastUpdate: "2026-09-08",
      environment: "production",
      userAgent: "zecible-bb/1.1",
      rules: [
        "不使用他人账户",
        "禁止 DoS",
        "PoC 需含最小复现",
      ],
      notes: "欧洲支付平台,186 条公开报告;重点:支付逻辑与金额篡改。",
      contacts: "bb@zecible.example",
      tags: ["payments", "eu", "fintech"],
      createdAt: "2026-09-10",
      updatedAt: "2026-09-10",
    },
    {
      id: "P-2026-005",
      name: "KOMOJU",
      source: "平台官方",
      url: "https://komoju.com/en/security",
      stage: "reporting",
      scopes: [
        "*.komoju.example",
        "api.komoju.example",
        "dash.komoju.example",
        "app.komoju.example",
        "staging.komoju.example",
      ],
      scopeCount: 5,
      maxBounty: 1000,
      minBounty: 100,
      publicReports: 646,
      lastUpdate: "2026-09-02",
      environment: "staging",
      userAgent: "KOMOJU-BugBounty/2.0",
      rules: ["仅在官方 staging 子域验证", "禁止服务器关闭类测试", "自注册灰度阶段"],
      notes: "646 条公开报告;自注册灰度:关注账号枚举与横向越权写法。",
      tags: ["payments", "ap", "jp"],
      createdAt: "2026-08-15",
      updatedAt: "2026-09-11",
    },
    /* ── 新加坡 / 马来西亚市场盘(SG-MY 2026 研究池) ───────────── */
    {
      id: "P-2026-006",
      name: "GovTech 新加坡政府科技局",
      source: "GovTech VDP/VRP",
      url: "https://www.tech.gov.sg",
      stage: "candidate",
      scopes: [
        "*.gov.sg",
        "singpass.gov.sg",
        "myinfo.gov.sg",
        "onemap.gov.sg",
      ],
      scopeCount: 4,
      maxBounty: 5000,
      minBounty: 250,
      publicReports: 12,
      lastUpdate: "2026-09-15",
      environment: "production",
      userAgent: "SG-Govt-VDP-Research/1.0",
      rules: [
        "VDP 面向全网公开,荣誉制无现金奖励",
        "VRP/GBBP 仅邀请制,奖金 $250–$5,000 美金",
        "禁止影响核心关键 ICT 系统稳定性的测试",
      ],
      notes:
        "政府众包安全全球风向标。先刷 VDP 高质量报告进视野,被邀请进 VRP/GBBP 私有池后才有高额奖金。",
      contacts: "https://www.tech.gov.sg/report_vulnerability",
      tags: ["新加坡", "政府", "vdp", "bugbounty", "sg"],
      createdAt: "2026-09-15",
      updatedAt: "2026-09-15",
    },
    {
      id: "P-2026-007",
      name: "Sea SRC (Shopee / Garena)",
      source: "Sea 自建 SRC",
      url: "https://src.sea.com",
      stage: "candidate",
      scopes: ["*.shopee.sg", "*.shopee.com", "*.garena.com", "*.seagroup.com"],
      scopeCount: 4,
      publicReports: 320,
      lastUpdate: "2026-09-14",
      environment: "production",
      userAgent: "Sea-SRC-Research/1.0",
      rules: ["遵守平台公告的禁区清单", "禁止影响真实用户交易", "PoC 需最小化"],
      notes: "冬海集团自建 SRC,接受全球白帽提交 Shopee/Garena 漏洞,现金奖励高。",
      contacts: "https://src.sea.com",
      tags: ["新加坡", "电商", "游戏", "高竞争", "sg"],
      createdAt: "2026-09-14",
      updatedAt: "2026-09-14",
    },
    {
      id: "P-2026-008",
      name: "Grab 超级 App",
      source: "HackerOne",
      url: "https://hackerone.com/grab",
      stage: "research",
      scopes: ["*.grab.com", "*.grabtaxi.com", "api.grab.com"],
      scopeCount: 3,
      publicReports: 410,
      lastUpdate: "2026-09-13",
      environment: "production",
      userAgent: "Grab-BB-Research/1.0",
      rules: ["禁止 DoS / 社工 / 大规模扫描", "支付逻辑仅验证至下单前"],
      notes:
        "长期运营极活跃的 HackerOne 计划,范围覆盖核心召车与 GrabPay 支付。优先打支付/订单状态机逻辑。",
      tags: ["新加坡", "超级App", "支付", "出行", "高竞争"],
      createdAt: "2026-09-13",
      updatedAt: "2026-09-13",
    },
    {
      id: "P-2026-009",
      name: "Crypto.com",
      source: "HackerOne",
      url: "https://hackerone.com/crypto_com",
      stage: "candidate",
      scopes: ["*.crypto.com", "*.crypto.org"],
      scopeCount: 2,
      publicReports: 265,
      lastUpdate: "2026-09-12",
      environment: "production",
      userAgent: "CDC-BB-Research/1.0",
      rules: ["Web3/钱包/交易所漏洞赏金极高", "禁止影响用户资产安全"],
      notes: "总部新加坡的加密货币巨头,百万美元级顶级 Bug Bounty 项目,针对 Web3/钱包/交易所。",
      tags: ["新加坡", "web3", "高额", "交易所"],
      createdAt: "2026-09-12",
      updatedAt: "2026-09-12",
    },
    {
      id: "P-2026-010",
      name: "MINDEF 新加坡国防部",
      source: "HackerOne 定时挑战赛",
      url: "https://hackerone.com",
      stage: "candidate",
      scopes: ["*.mindef.gov.sg", "*.defence.gov.sg"],
      scopeCount: 2,
      publicReports: 4,
      lastUpdate: "2026-09-11",
      environment: "staging",
      userAgent: "MINDEF-CTF-Research/1.0",
      rules: ["仅活动窗口内测试", "严格遵守活动公告的边界"],
      notes:
        "全球少数敢让民间黑客公开测试国防部网络的机构之一,定期与 HackerOne 办限定时间挑战赛,注意报名窗口。",
      tags: ["新加坡", "政府", "国防", "挑战赛"],
      createdAt: "2026-09-11",
      updatedAt: "2026-09-11",
    },
    {
      id: "P-2026-011",
      name: "MAS 新加坡金融管理局",
      source: "政府 BB 范围",
      url: "https://www.mas.gov.sg",
      stage: "candidate",
      scopes: ["www.mas.gov.sg", "masnet.mas.gov.sg"],
      scopeCount: 2,
      publicReports: 3,
      lastUpdate: "2026-09-10",
      environment: "production",
      userAgent: "MAS-BB-Research/1.0",
      rules: ["遵循 GovTech VDP 提交渠道", "金融核心系统谨慎验证"],
      notes: "央行官网与 MASNET 已被纳入新加坡政府 Bug Bounty 测试范围,走政府统一渠道。",
      tags: ["新加坡", "金融", "政府"],
      createdAt: "2026-09-10",
      updatedAt: "2026-09-10",
    },
    {
      id: "P-2026-012",
      name: "Razer 雷蛇",
      source: "众测平台(历史)",
      url: "https://www.razer.com",
      stage: "candidate",
      scopes: ["*.razer.com", "*.razerzone.com"],
      scopeCount: 2,
      publicReports: 35,
      lastUpdate: "2026-09-09",
      environment: "production",
      userAgent: "Razer-BB-Research/1.0",
      rules: ["电商/玩家账户/固件为关注点", "禁止影响玩家账户安全"],
      notes: "曾入驻众测平台,针对电商、玩家账户系统及硬件固件做漏洞悬赏,注意计划是否仍活跃。",
      tags: ["新加坡", "硬件", "游戏"],
      createdAt: "2026-09-09",
      updatedAt: "2026-09-09",
    },
    {
      id: "P-2026-013",
      name: "Maybank 马来亚银行",
      source: "私有 BB / VDP",
      url: "https://www.maybank.com",
      stage: "research",
      scopes: ["*.maybank.com.my", "*.maybank2u.com.my"],
      scopeCount: 2,
      publicReports: 8,
      lastUpdate: "2026-09-08",
      environment: "dedicated",
      userAgent: "MY-Fin-SRC-Research/1.0",
      rules: ["受 BNM RMIT 框架约束", "渗透测试与红蓝对抗外包制", "私有项目为主"],
      notes:
        "受马来西亚国家银行 RMIT(风险管理信息技术)框架硬性约束,每年巨额预算做渗透/红蓝;鲜有公开全民计划,多为私有 BB 外包(经本地服务商如 nCrypt / YesWeHack 亚洲分支)。",
      tags: ["马来西亚", "金融", "银行", "私有", "my"],
      createdAt: "2026-09-08",
      updatedAt: "2026-09-08",
    },
    {
      id: "P-2026-014",
      name: "Touch 'n Go 电子钱包",
      source: "私有计划(调研中)",
      url: "https://www.tngdigital.com.my",
      stage: "candidate",
      scopes: ["*.tngdigital.com.my", "*.touchngo.com.my"],
      scopeCount: 2,
      publicReports: 6,
      lastUpdate: "2026-09-07",
      environment: "production",
      userAgent: "MY-Fintech-Research/1.0",
      rules: ["电子钱包支付逻辑为关注点", "严禁真实资金测试"],
      notes: "大马头部电子钱包,受 BNM 约束,私有众测或经本地服务商承接,支付/风控逻辑价值高。",
      tags: ["马来西亚", "金融科技", "电子钱包", "私有"],
      createdAt: "2026-09-07",
      updatedAt: "2026-09-07",
    },
    {
      id: "P-2026-015",
      name: "Axiata / CelcomDigi 电信",
      source: "闭门众测(调研中)",
      url: "https://www.axiata.com",
      stage: "candidate",
      scopes: ["*.axiata.com", "*.celcomdigi.com"],
      scopeCount: 2,
      publicReports: 5,
      lastUpdate: "2026-09-06",
      environment: "staging",
      userAgent: "MY-Telco-Research/1.0",
      rules: ["内部 SOC 强大", "通常邀请特定白帽团队闭门众测"],
      notes:
        "大马最大电信巨头,内部安全运营(SOC)与应急响应机制强,通常邀请特定团队或经众测平台闭门测试。",
      tags: ["马来西亚", "电信", "运营商", "私有"],
      createdAt: "2026-09-06",
      updatedAt: "2026-09-06",
    },
    {
      id: "P-2026-016",
      name: "AirAsia / Capital A 亚航",
      source: "VDP(先行者)",
      url: "https://www.airasia.com",
      stage: "candidate",
      scopes: ["*.airasia.com", "*.capitala.com"],
      scopeCount: 2,
      publicReports: 10,
      lastUpdate: "2026-09-05",
      environment: "production",
      userAgent: "MY-Avia-Research/1.0",
      rules: ["Super App 线上资产多", "关注账户/预订/支付链路"],
      notes:
        "数字化转型典型,大量线上资产与 Super App 业务,大马境内较早尝试漏洞披露机制防御外部风险的民营巨头。",
      tags: ["马来西亚", "航空", "超级App"],
      createdAt: "2026-09-05",
      updatedAt: "2026-09-05",
    },
    {
      id: "P-2026-017",
      name: "MyCERT / CyberSecurity Malaysia",
      source: "官方通报渠道",
      url: "https://www.cybersecurity.my",
      stage: "candidate",
      scopes: ["*.gov.my", "*.cybersecurity.my"],
      scopeCount: 2,
      publicReports: 1,
      lastUpdate: "2026-09-04",
      environment: "production",
      userAgent: "MY-CSIRT-Research/1.0",
      rules: [
        "无常态化现金 BB",
        "协同披露(Coordinated Disclosure)",
        ".gov.my 严重漏洞优先走 MyCERT",
      ],
      notes:
        "马来西亚官方总接收口,无常态化现金机制;挖到大马政府网站严重漏洞可走 MyCERT 合法协同披露,赚安全圈声誉。",
      contacts: "https://www.mycert.org.my",
      tags: ["马来西亚", "政府", "vdp", "csirt"],
      createdAt: "2026-09-04",
      updatedAt: "2026-09-04",
    },
  ].map((p) => (p.createdAt ? p : { ...p, createdAt: now, updatedAt: now })) as BountyProgram[];
}

/* ── 存储 + 订阅 ────────────────────────────────────────────── */

function load(): BountyProgram[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as BountyProgram[];
      if (Array.isArray(parsed) && parsed.length > 0) {
        /* 种子合并:补入新版本 seed 中本地缺失的条目(不覆盖用户修改) */
        const s = seed();
        const existingIds = new Set(parsed.map((p) => p.id));
        const missing = s.filter((p) => !existingIds.has(p.id));
        if (missing.length > 0) {
          const merged = [...parsed, ...missing];
          try {
            localStorage.setItem(STORAGE_KEY, JSON.stringify(merged));
          } catch {
            /* noop */
          }
          return merged;
        }
        return parsed;
      }
    }
  } catch {
    /* 损坏则回退种子 */
  }
  const s = seed();
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(s));
  } catch {
    /* noop */
  }
  return s;
}

let programs: BountyProgram[] = load();
const listeners = new Set<() => void>();

function persist() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(programs));
  } catch {
    /* noop */
  }
}
function commit(next: BountyProgram[]) {
  programs = next;
  persist();
  listeners.forEach((l) => l());
}

export function getPrograms(): BountyProgram[] {
  return programs;
}

export function subscribePrograms(cb: () => void): () => void {
  listeners.add(cb);
  return () => listeners.delete(cb);
}

export function usePrograms(): BountyProgram[] {
  return useSyncExternalStore(subscribePrograms, getPrograms);
}

export function nextProgramId(): string {
  const max = programs.reduce((m, p) => {
    const n = parseInt(p.id.replace(/\D/g, ""), 10);
    return Number.isFinite(n) ? Math.max(m, n) : m;
  }, 0);
  return `P-2026-${String(max + 1).padStart(3, "0")}`;
}

/* ── 变更 ───────────────────────────────────────────────────── */

const today = () => new Date().toISOString().slice(0, 10);

export function addProgram(draft: ProgramDraft): BountyProgram {
  const id = draft.id ?? nextProgramId();
  const now = today();
  const scopes = Array.isArray(draft.scopes)
    ? draft.scopes.filter(Boolean)
    : (draft.scopes ?? "").split(/[,，\n]/).map((s) => s.trim()).filter(Boolean);
  const prog: BountyProgram = {
    id,
    name: (draft.name ?? "").trim(),
    source: draft.source || "平台官方",
    url: draft.url || undefined,
    stage: draft.stage ?? "candidate",
    scopes,
    scopeCount: scopes.length,
    maxBounty: draft.maxBounty,
    minBounty: draft.minBounty,
    publicReports: draft.publicReports ?? 0,
    lastUpdate: draft.lastUpdate || now,
    environment: draft.environment,
    userAgent: draft.userAgent || undefined,
    rules: Array.isArray(draft.rules) ? draft.rules : [],
    notes: draft.notes?.trim() ?? "",
    contacts: draft.contacts || undefined,
    tags: Array.isArray(draft.tags) ? draft.tags : [],
    createdAt: draft.createdAt ?? now,
    updatedAt: now,
  };
  commit([...programs, prog]);
  pushLog(`programs: ${prog.id} ${prog.name} 已入库 (${STAGE_LABEL[prog.stage]})`, "ok");
  return prog;
}

export function updateProgram(
  id: string,
  patch: ProgramDraft,
): BountyProgram | undefined {
  const target = programs.find((p) => p.id === id);
  if (!target) return undefined;
  const next = {
    ...target,
    ...patch,
    scopes: Array.isArray(patch.scopes) ? patch.scopes : target.scopes,
    updatedAt: today(),
  } as BountyProgram;
  next.scopeCount = next.scopes.length;
  commit(programs.map((p) => (p.id === id ? next : p)));
  pushLog(`programs: ${id} ${next.name} 已更新`, "ok");
  return next;
}

export function setProgramStage(id: string, stage: ProgramStage) {
  const target = programs.find((p) => p.id === id);
  if (!target || target.stage === stage) return;
  updateProgram(id, { stage });
  pushLog(
    `programs.flow: ${target.name} ${STAGE_LABEL[target.stage]} → ${STAGE_LABEL[stage]}`,
    "agent",
  );
}

export function removeProgram(id: string) {
  const target = programs.find((p) => p.id === id);
  if (!target) return;
  commit(programs.filter((p) => p.id !== id));
  pushLog(`programs: ${target.id} ${target.name} 已删除(含研究笔记)`, "warn");
}

/* ── 授权守卫:进入 approved 及之后阶段的前提条件 ───────────── */

export interface AuthCheck {
  ok: boolean;
  missing: string[];
}

export function checkAuthorization(p: BountyProgram | ProgramDraft): AuthCheck {
  const missing: string[] = [];
  const scopes = Array.isArray(p.scopes) ? p.scopes.filter(Boolean) : [];
  if (scopes.length === 0) missing.push("in-scope 清单为空");
  if (!p.authorizationProof?.trim()) missing.push("缺少授权证明(平台项目链接/邮件确认等)");
  if (!p.outOfScope || p.outOfScope.filter(Boolean).length === 0)
    missing.push("out-of-scope 清单为空(即使官方没有也请写「官方未明示」)");
  return { ok: missing.length === 0, missing };
}

/** 阶段流转;目标阶段 approved 及之后时强制授权检查,不通过则拒绝并返回原因 */
export function trySetProgramStage(
  id: string,
  stage: ProgramStage,
): { ok: boolean; reason?: string } {
  const target = programs.find((p) => p.id === id);
  if (!target || target.stage === stage) return { ok: false, reason: "程序不存在或阶段未变" };
  const GATED: ProgramStage[] = ["approved", "hunting", "reporting", "closed"];
  if (GATED.includes(stage)) {
    const check = checkAuthorization(target);
    if (!check.ok) {
      pushLog(`programs.guard: ${target.name} 流转被拒 — ${check.missing.join("; ")}`, "warn");
      return { ok: false, reason: check.missing.join("; ") };
    }
  }
  setProgramStage(id, stage);
  return { ok: true };
}

/* ── 跨组件信号(新程序弹窗 / 报告预填) ────────────────────── */

const newListeners = new Set<() => void>();
export function requestNewProgram() {
  newListeners.forEach((l) => l());
}
export function subscribeNewProgram(cb: () => void): () => void {
  newListeners.add(cb);
  return () => newListeners.delete(cb);
}

let prefillTarget: string | null = null;
const prefillListeners = new Set<() => void>();
export function requestReportPrefill(programId: string) {
  prefillTarget = programId;
  prefillListeners.forEach((l) => l());
}
export function subscribeReportPrefill(cb: () => void): () => void {
  prefillListeners.add(cb);
  return () => prefillListeners.delete(cb);
}
export function consumeReportPrefill(): string | null {
  const t = prefillTarget;
  prefillTarget = null;
  return t;
}

export { SOURCES };

/* ── 侦察运行记录(localStorage["bbp.recon.v1"],按程序聚合) ── */

const RECON_KEY = "bbp.recon.v1";

function loadRuns(): Record<string, ReconRun[]> {
  try {
    const raw = localStorage.getItem(RECON_KEY);
    if (raw) return JSON.parse(raw) as Record<string, ReconRun[]>;
  } catch {
    /* 损坏则重置 */
  }
  return {};
}

const runStore: Record<string, ReconRun[]> = loadRuns();
const runListeners = new Set<() => void>();

function persistRuns() {
  try {
    localStorage.setItem(RECON_KEY, JSON.stringify(runStore));
  } catch {
    /* noop */
  }
}

const EMPTY_RUNS: ReconRun[] = [];
export function getRunsByProgram(programId: string): ReconRun[] {
  return runStore[programId] ?? EMPTY_RUNS;
}

export function subscribeRuns(cb: () => void): () => void {
  runListeners.add(cb);
  return () => runListeners.delete(cb);
}

export function useReconRuns(programId: string): ReconRun[] {
  return useSyncExternalStore(subscribeRuns, () => getRunsByProgram(programId));
}

export function upsertRun(run: ReconRun) {
  const list = runStore[run.programId] ?? [];
  const idx = list.findIndex((r) => r.id === run.id);
  if (idx >= 0) list[idx] = run;
  else list.unshift(run);
  runStore[run.programId] = list;
  persistRuns();
  runListeners.forEach((l) => l());
}