import type { BountyProgram, ProgramDraft, ProgramStage } from "../data/programs";
import { STAGE_LABEL, STAGES } from "../data/programs";
import { findSkill, PHASE_LABEL, SKILLS } from "./skills";
import type { SkillPak } from "./skills";

/* ════════════════════════════════════════════════════════════════
   聊天命令解析器(纯函数,零副作用) — Worker 无关,便于测试与复用
   语法示例:
   添加 program Kiteworks 范围 *.kiteworks.com,cdn.kiteworks.com 上限 50000 阶段 candidate
   编辑 program Kiteworks 阶段 hunting
   查看 program Kiteworks / 搜索 金融
   列表 研究池 / 列表 candidate
   技能 / 技能 <环境自检|授权|信息收集|漏洞排查|POC|报告>
   授权 <程序名称>    → 生成 authorization.txt(scope + 四铁律风控)
   /help
   ════════════════════════════════════════════════════════════════ */

export type ChatCommand =
  | { kind: "add"; draft: ProgramDraft; message: string }
  | { kind: "edit"; targetId: string; field: string; value: string; patch: ProgramDraft; message: string }
  | { kind: "view"; query: string; matches: BountyProgram[]; message: string }
  | { kind: "list"; stage?: ProgramStage; matches: BountyProgram[]; message: string }
  | { kind: "skill"; action: "list" | "load"; skill?: SkillPak; skills?: SkillPak[]; message: string }
  | {
      kind: "authorization";
      text: string;
      program?: BountyProgram;
      message: string;
    }
  | { kind: "help"; message: string }
  | { kind: "unknown"; message: string };

/* 字段同义词 → BountyProgram 键 */
const FIELD_KEYS: Record<string, string> = {
  范围: "scopes",
  scope: "scopes",
  scopes: "scopes",
  上限: "maxBounty",
  最高: "maxBounty",
  maxbounty: "maxBounty",
  最小: "minBounty",
  最低: "minBounty",
  minbounty: "minBounty",
  来源: "source",
  网址: "url",
  阶段: "stage",
  环境: "environment",
  环境类型: "environment",
  ua: "userAgent",
  useragent: "userAgent",
  规则: "rules",
  笔记: "notes",
  竞争者: "publicReports",
  公开报告: "publicReports",
  报告数: "publicReports",
  联系: "contacts",
  contact: "contacts",
  标签: "tags",
  tag: "tags",
};

const STAGE_ALIAS: Record<string, ProgramStage> = {
  candidate: "candidate",
  候选: "candidate",
  "候选待研究": "candidate",
  research: "research",
  研究: "research",
  研究中: "research",
  approved: "approved",
  批准: "approved",
  已批准: "approved",
  hunting: "hunting",
  实测: "hunting",
  实测中: "hunting",
  测试中: "hunting",
  reporting: "reporting",
  报告: "reporting",
  closed: "closed",
  结案: "closed",
};

const ENV_ALIAS: Record<string, BountyProgram["environment"]> = {
  dedicated: "dedicated",
  专用: "dedicated",
  staging: "staging",
  测试: "staging",
  灰度: "staging",
  sandbox: "sandbox",
  沙箱: "sandbox",
  production: "production",
  生产: "production",
};

const STAGE_META = STAGES.map((s) => s.label);

function parseNumber(t: string | undefined): number | undefined {
  if (!t) return undefined;
  const n = parseInt(t.replace(/[^\d]/g, ""), 10);
  return Number.isFinite(n) ? n : undefined;
}

/** 把「键 值 键 值…」token 流解析为记录;无键开头则吞入值 */
function parseKeyValues(tokens: string[]): Record<string, string> {
  const out: Record<string, string> = {};
  let cur: string | null = null;
  for (const t of tokens) {
    const key = FIELD_KEYS[t.toLowerCase()];
    if (key) {
      cur = key;
      out[cur] = "";
    } else if (cur) {
      out[cur] = (out[cur] ? out[cur] + " " : "") + t;
    }
  }
  return out;
}

function matchPrograms(list: BountyProgram[], q: string): BountyProgram[] {
  const s = q.toLowerCase().trim();
  if (!s) return list;
  return list.filter(
    (p) =>
      p.name.toLowerCase().includes(s) ||
      p.id.toLowerCase().includes(s) ||
      p.tags.some((t) => t.toLowerCase().includes(s)) ||
      p.scopes.some((sc) => sc.toLowerCase().includes(s)) ||
      p.notes.includes(q),
  );
}

export function competitionLabel(n: number): string {
  return n > 100 ? "高" : n > 20 ? "中" : "低";
}

function startCommandVerb(
  input: string,
): "add" | "edit" | "view" | "list" | "help" | "skill" | "authorization" | null {
  const s = input.trim().toLowerCase();
  if (/^(添加|新增|add)(?=\s|$)/.test(s)) return "add";
  if (/^(编辑|修改|edit)(?=\s|$)/.test(s)) return "edit";
  if (/^(查看|搜索|view|show)(?=\s|$)/.test(s)) return "view";
  if (/^(列表|list|ls)(?=\s|$)/.test(s)) return "list";
  if (/^(技能|skill|skills|技能库)(?=\s|$)/.test(s) || s === "/skills") return "skill";
  if (/^(授权|authorization|auth)(?=\s|$)/.test(s)) return "authorization";
  if (/^\/?help(?=\s|$)|^帮助(?=\s|$)|^\?$/.test(s)) return "help";
  return null;
}

const startCommand = startCommandVerb;

export function parseCommand(input: string, list: BountyProgram[]): ChatCommand {
  const verb = startCommand(input);
  const tokens = input.trim().split(/\s+/);

  if (verb === "help") {
    return {
      kind: "help",
      message: [
        "CoAi Planner Kernel · 控制台规则",
        "  高危操作 BLOCKED → 等待人工审批 (approval_required)",
        "  单变量验证; 不批量枚举; 证据留档",
        "",
        "可用命令:",
        " 添加 program <名称> 范围 <scope,逗号分隔> 上限 <USD> 阶段 <候选/研究/批准/实测/报告/结案>",
        " 编辑 program <名称或ID> <字段> <新值>   // 字段:阶段/范围/上限/最小/网址/笔记/规则/UA/公开报告/环境",
        " 查看 program <名称> · 搜索 <关键字(名称/标签/scope)>",
        " 列表 研究池 或 列表 <阶段> (candidate/research/approved/hunting/reporting/closed)",
        " 技能 → 列出 SRC 狩猎六步技能库",
        " 技能 <环境自检|授权|信息收集|漏洞排查|POC|报告> → 装载可复制的 Skill Pak 提示词",
        " 授权 <程序名称> → 生成 authorization.txt(scope 白名单 + 四铁律风控)",
        "/help 显示本帮助",
        "",
        "输入含 workbuddy 可查看其注册状态。",
      ].join("\n"),
    };
  }

  if (verb === "add") {
    const afterVerb = tokens.slice(1);
    let name = "";
    let kvTokens: string[] = [];
    if (afterVerb[0] && afterVerb[0].toLowerCase() === "program") {
      afterVerb.shift();
    }
    // 首 token 为名称;若之后没有任何已知键,则整体视为名称
    if (afterVerb.length > 0) {
      const remainder = afterVerb.slice(1);
      const hasKey = remainder.some((t) => FIELD_KEYS[t.toLowerCase()]);
      name = hasKey ? afterVerb[0] : afterVerb.join(" ");
      kvTokens = hasKey ? remainder : [];
    }
    if (!name.trim()) {
      return {
        kind: "unknown",
        message: "「添加 program」需要一个名称。示例: 添加 program Kiteworks 范围 *.kiteworks.com 上限 50000 阶段 candidate",
      };
    }
    const kv = parseKeyValues(kvTokens);
    const scopes = (kv.scopes ?? "")
      .split(/[,，\s\n]+/)
      .map((s) => s.trim())
      .filter(Boolean);
    const draft: ProgramDraft = {
      name: name.trim(),
      source: kv.source || "平台官方",
      stage: kv.stage ? STAGE_ALIAS[kv.stage.toLowerCase()] ?? undefined : undefined,
      scopes: scopes.length > 0 ? scopes : undefined,
      maxBounty: parseNumber(kv.maxBounty),
      minBounty: parseNumber(kv.minBounty),
      publicReports: parseNumber(kv.publicReports),
      environment: kv.环境 ? ENV_ALIAS[kv.环境.toLowerCase()] ?? undefined : undefined,
      userAgent: kv.userAgent || undefined,
      notes: kv.notes || undefined,
    };
    return {
      kind: "add",
      draft,
      message: `解析完成,将新增 ${draft.name}${draft.stage ? `(阶段: ${STAGE_LABEL[draft.stage]})` : ""}${
        scopes.length ? ` · ${scopes.length} 个 scope` : " · 未填 scope,可在表单补充"
      }。请确认入库:`,
    };
  }

  if (verb === "edit") {
    const afterVerb = tokens.slice(1);
    if (afterVerb[0]?.toLowerCase() === "program") afterVerb.shift();
    if (afterVerb.length < 2) {
      return {
        kind: "unknown",
        message: "编辑需要:目标名称/ID + 字段 + 值。示例:编辑 program Kiteworks 阶段 hunting",
      };
    }
    const nameQ = afterVerb[0];
    const field = FIELD_KEYS[afterVerb[1].toLowerCase()];
    if (!field) {
      return {
        kind: "unknown",
        message: `不认识的字段「${afterVerb[1]}」。支持:阶段/范围/上限/最小/网址/笔记/规则/UA/竞争者/环境。`,
      };
    }
    const value = afterVerb.slice(2).join(" ").trim();
    const target = matchPrograms(list, nameQ)[0];
    if (!target) {
      return {
        kind: "unknown",
        message: `在研究池中没有找到「${nameQ}」。用 列表 研究池 查看现有条目。`,
      };
    }
    const patch = buildPatch(field, value);
    return {
      kind: "edit",
      targetId: target.id,
      field,
      value,
      patch,
      message: `将修改 ${target.id} ${target.name} 的「${afterVerb[1]}」为「${value}」。确认修改:`,
    };
  }

  if (verb === "view") {
    const q = tokens
      .slice(1)
      .filter((t) => t.toLowerCase() !== "program")
      .join(" ");
    const matches = matchPrograms(list, q);
    if (matches.length === 0) {
      return {
        kind: "view",
        query: q,
        matches: [],
        message: `未找到与「${q}」匹配的程序。试试「列表 候选」或换个关键字。`,
      };
    }
    return {
      kind: "view",
      query: q,
      matches,
      message: `匹配 ${matches.length} 条:`,
    };
  }

  if (verb === "list") {
    const param = tokens.slice(1).join(" ");
    if (!param || /研究池|全部|所有/.test(param)) {
      return {
        kind: "list",
        matches: list,
        message: `研究池共 ${list.length} 条:`,
      };
    }
    const stage = STAGE_ALIAS[param.trim().toLowerCase()];
    if (!stage) {
      return {
        kind: "unknown",
        message: `没看懂「${param}」。示例:列表 研究池 / 列表 candidate / 列表 候选。阶段:${STAGE_META.join(" / ")}`,
      };
    }
    const matches = list.filter((p) => p.stage === stage);
    return {
      kind: "list",
      stage,
      matches,
      message: matches.length
        ? `「${STAGE_LABEL[stage]}」共 ${matches.length} 条:`
        : `「${STAGE_LABEL[stage]}」暂无程序,试试「添加 program …」。`,
    };
  }

  if (verb === "skill") {
    const arg = tokens.slice(1).join(" ").trim();
    if (!arg) {
      return {
        kind: "skill",
        action: "list",
        skills: SKILLS,
        message: `SRC 狩猎六步技能库已加载,共 ${SKILLS.length} 个 Skill Pak(输入「技能 <名称>」装载):`,
      };
    }
    const skill = findSkill(arg);
    if (!skill) {
      return {
        kind: "unknown",
        message: `技能库中未找到「${arg}」。可用:${SKILLS.map((k) => `${PHASE_LABEL[k.phase]}(${k.en})`).join(" / ")}。输入「技能」查看全部。`,
      };
    }
    return {
      kind: "skill",
      action: "load",
      skill,
      message: `已装载 Skill Pak ${skill.phase}/6 · ${skill.name} — ${skill.description}`,
    };
  }

  if (verb === "authorization") {
    const q = tokens
      .slice(1)
      .filter((t) => t.toLowerCase() !== "program")
      .join(" ")
      .trim();
    const program = q ? matchPrograms(list, q)[0] : undefined;
    return {
      kind: "authorization",
      program,
      text: buildAuthorizationTxt(program),
      message: program
        ? `已根据 ${program.id} ${program.name} 的 scope 与规则生成 authorization.txt(请人工复核排除项与速率后使用):`
        : "已生成 authorization.txt 模板(未绑定程序,scope/排除项为占位,请务必人工核对后填写):",
    };
  }

  return {
    kind: "unknown",
    message:
      "没听懂这句话。可用:添加 program / 编辑 program / 查看 / 列表 / 技能 <名称> / 授权 <程序> / /help。输入 help 看语法。",
  };
}

/** 用 canonical 字段名 + 原始值构造 patch(规则/标签按逗号拆分) */
function buildPatch(field: string, value: string): ProgramDraft {
  if (field === "scopes") return { scopes: value.split(/[,，\n]+/).map((s) => s.trim()).filter(Boolean) };
  if (field === "stage") {
    const stage = STAGE_ALIAS[value.trim().toLowerCase()];
    return stage ? { stage } : {};
  }
  if (field === "maxBounty") return { maxBounty: parseNumber(value) };
  if (field === "minBounty") return { minBounty: parseNumber(value) };
  if (field === "publicReports") return { publicReports: parseNumber(value) ?? 0 };
  if (field === "environment") {
    const env = ENV_ALIAS[value.trim().toLowerCase()];
    return env ? { environment: env } : ({} as ProgramDraft);
  }
  if (field === "rules" || field === "tags") {
    const arr = value.split(/[,，\n]+/).map((s) => s.trim()).filter(Boolean);
    return field === "rules" ? { rules: arr } : { tags: arr };
  }
  if (field === "url") return { url: value };
  if (field === "userAgent") return { userAgent: value };
  if (field === "notes") return { notes: value };
  return {};
}

/* ════════════════════════════════════════════════════════════════
   authorization.txt 生成器(六步工作流 · 步骤2)
   绑定程序时自动注入其 scope 白名单 / 排除项 / UA;
   未绑定时输出占位模板。产物必须人工复核后方可用于自动化。
   ════════════════════════════════════════════════════════════════ */

const AUTH_GUARDRAILS = [
  "1. **控制测试频率**:所有发往目标的自动化请求必须主动限速(并发数 <= 5,每秒请求数 QPS <= 2)。严禁大规模压测或 DDoS。",
  "2. **业务零干扰**:严禁执行任何修改、增加、删除业务数据的操作。交易流程仅验证至「生成订单/待付款」步骤,严禁使用真实资金或虚假欺诈支付。",
  "3. **敏感数据风控**:偶遇或证明存在敏感用户数据(用户信息/凭证)时,严禁批量获取或导出。仅保存单条证明(PoC)即可。",
  "4. **Stop-on-Vuln**:一旦发现疑似漏洞或异常响应(未授权访问/SQLi 报错/敏感资产暴露),立即停止自动化深入利用,记录状态并转人工确认。",
];

function buildAuthorizationTxt(program?: BountyProgram): string {
  const now = new Date().toISOString().slice(0, 10);
  const scopes =
    program && program.scopes.length > 0 ? program.scopes.join(", ") : "[待填写:授权目标主域名,例如 *.example.com]";
  const exclusions =
    program && program.rules.length > 0 ? program.rules.join("; ") : "[待填写:排除目标(Out of Scope)]";
  const ua = program?.userAgent ? `\n* 测试 UA:[${program.userAgent}]` : "";
  const src = program ? `\n* 授权来源:[${program.source}${program.url ? ` · ${program.url}` : ""}]` : "";
  return [
    "# Authorization 授权证书(CoAi 生成,需人工复核)",
    `生成时间:${now}`,
    program ? `绑定程序:${program.id} ${program.name}(${STAGE_LABEL[program.stage]})` : "绑定程序:未绑定(模板)",
    src,
    "",
    "## 1. 授权范围(Scope)",
    `* 授权目标主域名(Scope):${scopes}`,
    "* 允许测试的子域:仅限上述主域名下的资产及后续识别出的确属该集团的子资产。",
    `* 排除目标(Out of Scope):${exclusions}`,
    ua,
    "* 测试窗口:[待填写起止日期]",
    "",
    "## 2. 核心执行规则(强制遵守,不可由 AI 解除)",
    ...AUTH_GUARDRAILS.map((g) => `- ${g}`),
    "",
    "## 3. 执行约束",
    "- 本文件保存为工作目录 authorization.txt;每次执行探测/扫描命令前必须比对,冲突即停止并告警。",
    "- 人工核验未通过前,禁止进入任何主动动作;approval_required 技能需在控制台人工审批。",
    "- 发现泄露凭据 → 禁止使用,仅允许受控上报。",
  ].join("\n");
}