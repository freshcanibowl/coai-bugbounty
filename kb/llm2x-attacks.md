# LLM 介导的 Web 攻击 (kb/llm2x-attacks.md)

> 源:Tsigkopoulos & Ntantogian《From Prompt Injection to Web Exploitation: Revisiting
> Classic Vulnerabilities in LLM-Integrated Applications》(学术论文, 28 页)。
> 这是 kb/ai-security.md AI 应用赏金面的**系统化展开** — 定义了 LLM2X 攻击类。

## 核心概念:LLM2X
攻击者控制的输入经 LLM 集成应用**转换后**到达传统 web 漏洞的 sink。
LLM 通常不创造漏洞本身 — 它是**中介层/混淆代理人(confused deputy)**,
把攻击者影响带入信任模型输出的组件。

## LLM2X 变体清单(对应 kb/vuln-gotchas.md 的验证标准)
| 变体 | 机制 | 验证要点 |
| --- | --- | --- |
| LLM2SQLi | 提示注入让 LLM 生成含注入的 SQL | 证明数据提取,不是只让 LLM"说出"SQL 文本 |
| LLM2XSS | LLM 输出未转义直接渲染 | origin 上 JS 执行 |
| LLM2SSTI | 注入模板语法经 LLM 到服务端渲染 | `{{7*7}}`→49 + 引擎识别 |
| LLM2CommandInjection | 工具调用把 LLM 输出当 shell 命令执行 | 带内 `id`/`whoami` 输出 |
| LLM2IDOR | LLM 工具调用绕过对象级鉴权 | 双账号 A/B |
| LLM2CSRF | LLM 代理的动作缺 CSRF 防护 | 敏感动作 + SameSite 验证 |
| LLM2XXE | 经 LLM 的 XML 处理解析实体 | 文件内容或 OOB 回调 |
| LLM2SSRF | LLM 发起请求到内网/元数据 | 入站回调 + 可达性证明 |

论文实验:LLM2SSRF 在 7 个模型 × 5 场景下易感性差异巨大 →
**漏洞在应用架构,不在模型**;同一模型换个架构就从安全变可利用。

## 防御分层(论文结论,可用于报告 Remediation 段)
1. Prompt 层:输入/输出过滤
2. 模型层:对齐/拒答训练(不可靠,单独使用无效)
3. **应用层(最关键)**:LLM 输出到 sink 之间必须有传统校验(参数化查询、
   转义、鉴权) — "信任边界必须位于 LLM 输出之后"
4. 网络层:工具调用的出口白名单(缓解 LLM2SSRF)

## 赏金实战
- 测 AI 功能时:把 LLM 当作"用户输入的放大器"而不是信任边界
- 每个 LLM2X 发现按对应传统漏洞类的 gotcha 标准验证与评级
- 报告里引用本论文的分类学可提升说服力(LLM2SSRF 场景已发表)
