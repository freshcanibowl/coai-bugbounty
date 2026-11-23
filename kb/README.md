# CoAi 白帽知识库 (Knowledge Base)

> 项目内单一知识源(single source of truth)。所有方法论、平台语法、判定标准在此集聚,
> 需要时由 Skill Paks、报告生成器和预检引擎引用。白帽专用:仅授权目标。

## 目录
1. [`markdown-syntax.md`](markdown-syntax.md) — YesWeHack 报告 Markdown 语法(attachment 引用、转义、禁用 img)
2. [`ywh-report-structure.md`](ywh-report-structure.md) — YWH 报告必备七段结构 + 平台字段分离
3. [`triage-checklist.md`](triage-checklist.md) — 提交前分诊预检(READY / NEEDS FIXES / DO NOT SUBMIT)
4. [`vuln-gotchas.md`](vuln-gotchas.md) — 按漏洞类的最小证据要求 + 常见 N/A 误报 + 夸大陷阱
5. [`recon-methodology.md`](recon-methodology.md) — 被动侦察方法论(对应本应用流水线 6 模块)
6. [`compliance.md`](compliance.md) — 6 项合规预签与 PII 遮罩规范
7. [`2fa-bypass.md`](2fa-bypass.md) — 2FA/OTP 绕过检查清单(逻辑/客户端/令牌生命周期/限速)
8. [`api-security.md`](api-security.md) — OWASP API Top 10 + API 资产发现(与流水线对接)
9. [`burp-suite.md`](burp-suite.md) — Burp Suite 用法与白帽使用守则
10. [`ai-security.md`](ai-security.md) — AI/ML/LLM 系统安全与 AI 应用赏金面
11. [`rest-api-hacking.md`](rest-api-hacking.md) — REST 端点结构侦察 + CRUD/方法映射 + Gateway 面
12. [`web-hacking-basics.md`](web-hacking-basics.md) — 经典三层攻击面框架(服务器/应用/用户)
13. [`aws-pentest.md`](aws-pentest.md) — AWS 攻击面与审计工具箱(Prowler/ScoutSuite 等)
14. [`rdp-security.md`](rdp-security.md) — RDP MitM 原理与防御清单
15. [`ai-threat-landscape.md`](ai-threat-landscape.md) — AI 威胁面 2025 + 治理框架 + Agent 自适应威胁
16. [`bug-bounty-scratch.md`](bug-bounty-scratch.md) — 程序选择/漏洞地图/方法论/工具分级
17. [`black-hat-bash.md`](black-hat-bash.md) — Bash 脚本化侦察/扫描 + 可移植想法(diff 告警、Nuclei 模板)
18. [`llm-assisted-security.md`](llm-assisted-security.md) — LLM 双面性 + 提示工程纪律 + 防幻觉规则

## 收录说明
- 《Bypasses for the most popular WAFs》为纯图片 PDF 无文字层,未收录(如需可另行 OCR)。
- 《CCNA COMMANDS》为网络工程师认证命令表,与赏金工作流无直接关系,未收录。
- 《Closing the Execution Gap》(EDR 硬件遥测检测无文件执行)偏防御工程,属防御方视角,
  如需防御向知识可后续收录。

引用方式:任何 Skill/组件引用知识时写 `kb/<file>#section`,不复制全文,避免内容漂移。
