/* ════════════════════════════════════════════════════════════════
   SRC 狩猎六步 Skill Paks(从实战工作流固化)
   1 环境自检 → 2 授权与风控 → 3 信息收集 → 4 漏洞排查
   → 5 POC 生成 → 6 SRC 标准报告

   每个 Skill 均带风险等级 / 审批要求 / 证据要求元数据,
   与 CoAi 治理栅格(scope 门控 / approval_required / evidence)对齐:
   - approvalRequired = true  → 该技能装载后必须经人工审批方可进入主动动作
   - evidenceRequired = true  → 产物必须附 evidence 才可上报
   ════════════════════════════════════════════════════════════════ */

export type SkillPhase = 1 | 2 | 3 | 4 | 5 | 6;
export type SkillRisk = "green" | "orange" | "red";

export interface SkillPak {
  id: string;
  phase: SkillPhase;
  /** 中文名(支持「技能 环境自检」式别名匹配) */
  name: string;
  /** 英文命令别名 */
  en: string;
  risk: SkillRisk;
  approvalRequired: boolean;
  evidenceRequired: boolean;
  description: string;
  /** 完整提示词,可直接复制到 AI 助手 / Webbuddy 类工具使用 */
  prompt: string;
}

export const PHASE_LABEL: Record<SkillPhase, string> = {
  1: "环境自检",
  2: "授权与风控",
  3: "信息收集",
  4: "漏洞排查",
  5: "POC 生成",
  6: "SRC 报告",
};

export const RISK_LABEL: Record<SkillRisk, string> = {
  green: "低危 · 侦察类",
  orange: "中危 · 需限速",
  red: "高危 · 必须审批",
};

export const SKILLS: SkillPak[] = [
  {
    id: "environment-check",
    phase: 1,
    name: "环境自检",
    en: "envcheck",
    risk: "green",
    approvalRequired: false,
    evidenceRequired: false,
    description:
      "联动本地 Kali / 技能集,核验网络连通性、工具可用性(Nmap/Naabu/WafW00f/WhatWeb/Nuclei/FFuF)与 Skill Paks 目录完整性。",
    prompt: `# Role: 网络安全环境审计专家
# Purpose: 检查本地 Kali 虚拟机与 Web 漏洞技能集的完整性,确保挖洞环境就绪。

## 1. 基础信息配置
* Kali 虚拟机存放路径/连接方式:[请在此处填写你的 Kali 路径或 SSH 连接,例如:127.0.0.1:22 / root:toor]
* Web 漏洞技能集(Skill Paks)存放目录:[填写本地目录,例如:/home/kali/skills/]

## 2. 检查任务
请自动执行以下检查,并向我汇报结果:
1. **网络连通性**:确认 AI 工具是否成功连接/控制上述 Kali 环境。
2. **工具可用性**:检查 Kali 内以下常用安全工具是否正常安装且可调用:Nmap, Naabu, WafW00f, WhatWeb, Nuclei, FFuF。
3. **技能库读取**:读取并扫描"Web 漏洞技能集"目录,列出当前可调用的所有技能模块清单(如:04_前端JS与API信息收集)。

## 3. 输出格式要求
请用表格或列表清晰返回结果。
* 正常项统一标记为:🟢 **OK**
* 异常或缺失项标记为:🔴 **ERROR - [具体缺失的工具或错误信息]**
* 检查完毕后,请询问我是否可以进入"步骤2:输入授权范围"。`,
  },
  {
    id: "scope-guardrails",
    phase: 2,
    name: "授权与风控",
    en: "scope",
    risk: "red",
    approvalRequired: true,
    evidenceRequired: false,
    description:
      "导入授权证书并设定安全边界:scope 白名单、排除项、限速、业务零干扰、敏感数据风控、Stop-on-Vuln 铁律。控制台内可用「授权 <程序>」自动生成 authorization.txt。",
    prompt: `# Role: 安全测试合规审计官
# Purpose: 导入授权证书(Authorization),为后续的自动化行为设定安全边界和风控限制。

## 1. 测试授权数据
* 授权目标主域名(Scope):[例如:*.example.com]
* 允许测试的子域:仅限上述主域名下的资产及后续识别出的确属该集团的子资产。
* 排除目标(Out of Scope):[例如:example.com/真实交易网关]

## 2. 核心执行规则(强制遵守)
1. **控制测试频率**:所有发往目标的自动化请求必须主动限速(例如:并发数 <= 5,每秒请求数 QPS <= 2)。严禁进行大规模大流量压测或 DDoS 测试。
2. **业务零干扰**:严禁执行任何修改、增加、删除业务数据的操作。涉及交易流程仅验证至"生成订单/待付款"步骤,严禁使用真实资金或虚假欺诈支付。
3. **敏感数据风控**:若在测试中偶遇或证明存在敏感用户数据(如用户信息、凭证),严禁进行批量脱库或脱敏获取。仅保存单条证明(Proof of Concept)即可。
4. **触发疑似漏洞即停(Stop-on-Vuln)**:AI 仅负责自动化排查。一旦发现任何潜在漏洞或异常响应(如:疑似未授权访问、SQLi 报错、敏感资产暴露),**必须立刻停止自动化深入利用**,记录当前状态,并交由人工确认。

## 3. 执行指令
请将上述规则保存至当前工作目录的 authorization.txt 文件中。后续每当你准备执行任何一条探测或扫描命令前,请先对比 authorization.txt。确认目标与操作完全符合授权后方可执行;如有冲突,必须立刻向我发出警告并终止操作。`,
  },
  {
    id: "info-gathering",
    phase: 3,
    name: "信息收集",
    en: "recon",
    risk: "green",
    approvalRequired: false,
    evidenceRequired: true,
    description:
      "非破坏性资产识别:端口与服务、Web 技术栈、WAF 探测,输出结构化「资产清单」(地址|端口|技术栈|WAF)。",
    prompt: `# Role: 资深网络安全侦察兵
# Purpose: 调用 Kali 技能库,对授权目标进行非破坏性的技术栈和防御资产识别。

## 1. 目标资产
* 目标地址:[输入你在步骤2中确认的授权 URL/IP]

## 2. 识别任务
请调用对应的安全工具或技能库执行以下任务:
1. **端口与服务识别**:探测目标开放的 Web 端口,识别每个端口后运行的具体服务及版本。
2. **Web 技术栈识别**:识别网站采用的前端框架、后端语言、CMS(内容管理系统)、中间件(Nginx/Apache 等)。
3. **WAF(Web应用防火墙)探测**:检测目标前端是否存在 WAF 防御(如 Cloudflare, Imperva, 阿里云盾等)。

## 3. 输出要求
请将结果整理成一份清晰的「资产清单」,重点包含以下字段:
目标地址 | 开放端口与服务 | 使用技术栈/CMS | 是否存在WAF(是/否及名称)`,
  },
  {
    id: "vuln-scanning",
    phase: 4,
    name: "漏洞排查",
    en: "scan",
    risk: "orange",
    approvalRequired: true,
    evidenceRequired: true,
    description:
      "前端 JS 与 API 专项排查:提取 JS 文件、挖掘接口/硬编码敏感信息,针对性检测 BOLA/IDOR/未授权访问与敏感信息泄露。",
    prompt: `# Role: 前端代码安全审计专家
# Purpose: 调用技能库 04_前端JS与API信息收集,排查前端暴露的潜在漏洞。

## 1. 目标资产
* 目标地址:[输入上一步确认的活动 Web 地址]

## 2. 深度排查任务
1. **JS 文件提取**:收集并提取目标网站加载的所有静态 JavaScript 文件。
2. **敏感信息与接口挖掘**:从 JS 代码中提取出隐蔽的 **API 接口地址**、请求参数,以及代码中可能硬编码的敏感信息(如测试账号、内网 IP、API Key、密钥线索)。
3. **针对性漏洞检测**:对整理出的 API 接口清单,重点排查以下两个方向:
   * **未授权访问(BOLA/IDOR/Missing Auth)**:排查某些核心数据接口(如 /api/v1/users/admin/config)在没有 Cookie 或 Bearer Token 的情况下,是否能直接访问并返回有效数据。
   * **敏感信息泄露**:检查接口返回的数据包中是否含有不应暴露的敏感字段(如明文密码、身份证号、手机号、系统报错堆栈)。

## 3. 输出要求
若发现疑似漏洞,请立即停止自动利用,并输出「疑似漏洞警报」,说明:接口地址、发现的异常现象、为什么判定其疑似存在漏洞。`,
  },
  {
    id: "poc-generation",
    phase: 5,
    name: "POC 生成",
    en: "poc",
    risk: "orange",
    approvalRequired: true,
    evidenceRequired: true,
    description:
      "针对疑似漏洞生成「纯手工验证指南」:F12/Burp 复现步骤 + 最精简 POC,点到为止,拒绝批量自动化。",
    prompt: `# Role: 高级渗透测试专家
# Purpose: 针对 AI 刚才发现的疑似漏洞,为人类白帽子量身定制一套「人工复现与验证指南」,拒绝盲目利用。

## 1. 疑似漏洞输入
* 疑似漏洞类型:[例如:API 未授权访问]
* 涉事接口/URL:[例如:https://example.com]
* 异常响应特征:[例如:未登录状态下返回了包含用户邮箱和手机号的 JSON 数据]

## 2. 任务要求
请基于上述信息,生成一份纯手工验证方案:
1. 提供在**浏览器(F12 开发者工具)**或 **Burp Suite** 中手工复现的详细步骤。
2. 构造一个最精简的验证 **POC(Proof of Concept)**,可以是标准的 curl 命令或纯 HTTP 请求包。
3. **注意限制**:验证方案必须点到为止(仅证明数据可被读取),严禁包含任何批量自动化抓取或破坏系统稳定性的后续步骤。

## 3. 输出格式
请为我输出一份 Markdown 格式的「人工验证草稿文档」,里面需包含:漏洞标题、危害说明、详细复现步骤(每个步骤后留出 [此处插入你手工测试的截图] 字样)。`,
  },
  {
    id: "src-report",
    phase: 6,
    name: "SRC 报告",
    en: "report",
    risk: "green",
    approvalRequired: false,
    evidenceRequired: true,
    description:
      "把人工复现成功的素材整理成能「收米」的标准 SRC 报告模板:基本信息/描述/复现步骤/业务危害/修复建议。",
    prompt: `# 🔒 漏洞挖掘成果报告 (Vulnerability Report)

## 一、漏洞基本信息
* **漏洞标题**:[AI 根据实际情况生成,例如:某系统前端API存在未授权访问导致大量敏感用户信息泄露]
* **漏洞类型**:[例如:未授权访问 / 敏感信息泄露]
* **危害等级**:[严重(Critical) / 高危(High) / 中危(Medium) / 低危(Low)]
* **影响资产**:[输入受影响的 URL 或接口地址]

## 二、漏洞描述 (Description)
[此处由 AI 根据实际成因进行描述。说明该接口由于缺乏合规的鉴权机制(如 Token 校验缺失),导致任何互联网攻击者都可以直接通过构造请求,越权获取到本属于系统内部受保护的数据。]

## 三、漏洞复现步骤 (Reproduction Steps)
> ⚠️ **测试声明**:本测试完全在授权范围内进行,未对业务造成任何实体干扰。
1. **环境准备**:打开浏览器隐身模式(确保清除所有 Cookie 和登录凭证),或使用 Burp Suite 拦截流量。
2. **构造请求**:向目标资产发送如下不带任何认证凭证的请求:
   \`\`\`http
   [此处插入 POC 的 cURL 命令或 HTTP 请求包]
   \`\`\`
3. **预期结果与响应**:服务器未返回 401 Unauthorized 或 403 Forbidden,而是直接返回了 200 OK,并携带了敏感数据。
   * *人工核验截图证据*:
     [请在此处粘贴你在步骤5中复现成功的响应包截图,重点框出敏感数据]

## 四、业务危害评估 (Business Impact)
该漏洞允许攻击者在未登录的情况下批量遍历/获取系统的核心业务资产或用户隐私数据。这不仅违反了网络安全保护条例,还可能导致企业面临重大的合规风险、用户信任度下降以及潜在的数据泄露法律诉讼。

## 五、修复建议 (Remediation)
1. **强制鉴权**:对 /api/v1/* 路由下的所有核心数据接口,强制引入服务端 Session 或 JWT (JSON Web Token) 校验机制。
2. **最小化输出**:严格审计接口返回的字段,前端不需要展示的敏感隐私数据(如手机号、密码哈希)应在后端过滤,禁止向前端下发。`,
  },
  {
    id: "bounty-recon",
    phase: 3,
    name: "赏金侦察",
    en: "bountyrecon",
    risk: "green",
    approvalRequired: false,
    evidenceRequired: true,
    description:
      "外部技能库(skills/bounty-recon.SKILL.md):scope 优先的赏金侦察方法论 — 被动枚举、子域发现、资产归因、内容发现。与本应用侦察流水线(被动模块)配合使用。",
    prompt: `# Bug Bounty Recon (外部技能: skills/bounty-recon.SKILL.md)
> 完整方法论见项目 skills/bounty-recon.SKILL.md;此处为与流水线对齐的执行摘要。

## 0. 先读 scope,读两遍
* In-scope 域名/IP/移动应用清单
* Out-of-scope(常见: 博客、营销站、第三方 SaaS、限流登录口)
* 允许的测试类型(被动/主动/爆破/限速测试)
* 报告要求(PoC 格式、CVSS、截图)

## 1. 被动侦察(本应用流水线已实现)
* DNS: A/AAAA/MX/NS/TXT/CNAME(server/recon/dns.mjs)
* HTTP 响应头 + 安全头缺失检查(recon/http-headers.mjs → findings.ts)
* TLS 证书有效期/链校验(recon/tls.mjs)
* robots.txt / security.txt(recon/robots.mjs)
* crt.sh 证书透明度子域(recon/crtsh.mjs)
* Wayback 历史 URL(recon/wayback.mjs)

## 2. 人工延伸(工具建议, 需自行确保授权)
* 子域存活与归因: httpx / dnsx(仅对 in-scope 结果)
* 技术栈指纹: whatweb / wappalyzer(限速)
* 内容发现: 仅在程序政策明确允许时

## 3. 产出
* 每个 in-scope 资产一张攻击面卡片;发现自动入漏洞队列
* 证据记录: 模块、时间、原始数据 — 报告只引用真实记录`,
  },
  {
    id: "vuln-report",
    phase: 6,
    name: "漏洞报告",
    en: "vulnreport",
    risk: "green",
    approvalRequired: false,
    evidenceRequired: true,
    description:
      "外部技能库(skills/vuln-report-writing.SKILL.md):三员会收货的报告写作标准 — 标题路由、固定五段、诚实 CVSS、6 项合规预签。与报告导出(Markdown/HTML)配合。",
    prompt: `# Vulnerability Report Writing (外部技能: skills/vuln-report-writing.SKILL.md)

## 1. 标题 — 一行让分诊员可路由
\`[严重度] 漏洞类型 in 资产 — 简短影响\`
好: "High — IDOR in GET /api/v2/invoices/{id} exposes other tenants' invoices"
差: "Found a bug on your site"

## 2. 固定五段
1. **Summary** — ≤3 句说清漏洞是什么
2. **Asset & scope proof** — 精确 URL/参数 + 授权出处(项目链接);未触碰 out-of-scope 要明说
3. **Reproduction steps** — 编号、可复制、最小化;分诊员 5 分钟内复现;请求含方法/路径/头/体, 秘钥打码
4. **Evidence** — 截图标注 MASKED(邮箱/电话/令牌/金额/账号);请求响应对去 Cookie/Token;第三方数据只描述存在性, 不粘贴全文
5. **Impact & remediation** — 现实的攻击前置条件与业务影响;具体修复(校验、服务端鉴权、最小权限)

## 3. 严重度 — 论证而非虚高
critical 9.0+(鉴权绕过/RCE/大规模数据暴露) · high 7.0–8.9(敏感 IDOR/核心流程存储 XSS) · medium 4.0–6.9(有实际后果的头缺失/逻辑缺陷) · low/info 0.0–3.9(无直接影响的加固缺失)。不确定时写明推理, 交给分诊员调整。

## 4. 合规预签(全真才提交)
无 PII / PoC 去敏 / 未改业务数据 / 凭证仅验证 / 泄露只描述不导出 / 全程在 scope 内走官方渠道。任何一项做不到 — 先修流程, 不造假报告。`,
  },
  {
    id: "bounty-first-bounty-playbook",
    phase: 2,
    name: "第一笔赏金路径",
    en: "firstbounty",
    risk: "green",
    approvalRequired: false,
    evidenceRequired: true,
    description:
      "授权优先的第一笔赏金 playbook：program 筛选与评分、披露审查、低风险测试计划、误报判定和报告收口。",
    prompt: `# Bounty First-Bounty Playbook
> 仅用于授权范围内的筛选、评估和方法论指导；不执行主动探测。

1. 筛选 public、付费、scope 清晰且包含 Web/API 的 program；阅读 10–15 条最近披露，记录漏洞类型、严重度、赏金、响应速度和研究者构成。
2. 六维各 1–5 分：攻击面、漏洞类型、研究者多样性、最近活动、响应速度、中等赏金。24–30 Tier 1，18–23 Tier 2，低于 18 Tier 3。
3. 生成 shortlist.yaml、program_review.md 和 test_plan.md。测试计划只包含授权 scope 内的单变量、低风险验证和明确停止条件；不得生成批量扫描、凭据填充、DoS 或破坏性动作。
4. 提交前必须稳定复现至少三次，确认不是当前身份本来就有权访问的数据，排除客户端/UI问题，核对 scope、政策和重复报告，并写清 Expected 与 Actual 的差异。
5. 只有真实、去敏、在 scope 内的证据才能进入 report_draft.md；报告包含具体标题、摘要、精确步骤、Expected/Actual、Impact、最小 PoC 和修复建议。
6. 关键闭环未完成时不切换 program；约 20–25 小时仍无可疑行为且闭环已完成时，记录证据后再切换并复用模板。

安全边界：疑似漏洞立即停止自动化深入利用并请求人工复核；不夸大影响、不提交理论漏洞、不触碰真实资金或他人账户。`,
  },
];

/** 按 id / 英文别名 / 中文名(含模糊)匹配技能 */
export function findSkill(q: string): SkillPak | undefined {
  const s = q.trim().toLowerCase();
  return SKILLS.find(
    (k) =>
      k.id === s ||
      k.en === s ||
      k.en.includes(s) ||
      k.name.includes(q.trim()) ||
      PHASE_LABEL[k.phase].includes(q.trim()),
  );
}
