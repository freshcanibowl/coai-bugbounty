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
19. [`file-upload.md`](file-upload.md) — 文件上传绕过清单 + 影响映射 + 报告标准
20. [`edr-hardware-telemetry.md`](edr-hardware-telemetry.md) — EDR 检测演进(防御方视角)+ 最小影响验证原则
21. [`crypto-trust-and-llm-eval.md`](crypto-trust-and-llm-eval.md) — 密码学信任侵蚀 + LLM 报告评估方法
22. [`vuln-research-zero-day.md`](vuln-research-zero-day.md) — ⭐ 漏洞研究方法论(taint 分析/变体分析/fuzzing)
23. [`llm2x-attacks.md`](llm2x-attacks.md) — LLM2X 攻击分类学(LLM 介导的传统漏洞)
24. [`emerging-attack-surfaces.md`](emerging-attack-surfaces.md) — 防火墙误配置测量 + SANS 五大 + GenAI 提权实验
25. [`hackerone-submission.md`](hackerone-submission.md) — HackerOne 提交六要素 + 严重度评估 + PoC 标准 + 提交后流程
26. `[telenor-playbook.md](telenor-playbook.md)` — ⭐ 真实项目作战手册（合格/不合格矩阵 + 研究漏斗 + 失败分支）
26. [`owasp-llm-top10.md`](owasp-llm-top10.md) — ⭐ OWASP LLM Top 10 2026 官方清单 + 事件数据验证
27. [`api-basics-and-mobile.md`](api-basics-and-mobile.md) — API 概念地基 + iOS 应用测试路径
28. [`password-reset-ato.md`](password-reset-ato.md) — 密码重置 ATO 清单(令牌操纵/Header 注入/邮件注入)
29. [`agentic-cloud-security.md`](agentic-cloud-security.md) — Agentic AI 云安全(SANS 防御架构)
30. [`ssrf-guide.md`](ssrf-guide.md) — SSRF 完全指南(类型/升级链/触发点/绕过/Remediation)
31. [`web-hacking-101.md`](web-hacking-101.md) — 实例驱动赏金入门(30+ 真实披露报告解析)
32. [`web-hacking-arsenal.md`](web-hacking-arsenal.md) — 现代 Web 渗透实战(JWT/OAuth/SAML/SameSite/逻辑缺陷/走私)

## 收录说明
- 《Bypasses for the most popular WAFs》为纯图片 PDF 无文字层,未收录(如需可另行 OCR)。
- 《CCNA COMMANDS》为网络工程师认证命令表,与赏金工作流无直接关系,未收录。
- 《Cloud_Hacking》为纯图片 PDF 无文字层(150 页),未收录(如需可另行 OCR)。
- 《Develop your own RAT — EDR & AV Defense》(Dobin Rutishauser, 85 页)为**红队 RAT
  开发/EDR 绕过教程**,属攻击方实施材料:其内容(自研 C2、免杀)不在白帽赏金工作流内,
  检测原理部分已由《Closing the Execution Gap》覆盖(kb/edr-hardware-telemetry.md),未收录。
- 《Donut Malware Analysis》(161 页)为恶意软件样本分析教程(Remcos 加载器),
  属恶意软件分析方向而非赏金方向;如你明确要做防御分析工作可另行评估收录,默认未收录。
- 《Hacking: The Art of Exploitation 2nd ed》(492 页)为底层 exploitation 教材
  (内存破坏/shellcode/密码学 C 实现),属二进制漏洞研究方向,超出 web 赏金工作流;
  如转向二进制研究可另行评估,未收录。
- 《From Day Zero To Zero Day》与《From_Day_Zero_to_Zero_Day》为同一文件(MD5 相同),
  收录一份。注:文件名有误导性 — 实际内容是 Eugene Lim《From Day Zero to Zero Day》
  (漏洞研究方法论),非"零日攻击"类内容。

### 2026-11-24 第二批排查
- 《Hacking Windows — Hooking Windows Named Pipes》(Synacktiv, 8 页)为 Windows 内核/
  IPC 特权提升红队技术(Named Pipe ACL 攻击 SYSTEM 进程),属本地提权方向,未收录。
- 《Hacking iOS VoLTE》(28 页)为电信协议栈研究(LTE/EPC 语音面),移动核心网方向,
  与 web/app 赏金工作流无关,未收录。
- 《Kali Linux Network Scanning Cookbook》(452 页, 2014)为网络扫描菜谱 — 内容被
  kb/recon-methodology.md(被动优先)与 kb/black-hat-bash.md(主动扫描的授权纪律)
  覆盖理念;端口扫描类技巧在赏金 v1 不使用,未收录。
- 《Kali Linux CTF Blueprints》(190 页, 2014)为 CTF 赛题搭建指南,属 CTF 方向,未收录。
- 《Malware_Analysis_API_Call_Sequences》(15 页)为恶意软件 ML 特征工程论文(API 调用
  序列分析),属恶意软件分析方向,未收录(与此前 RAT/恶意软件类材料的立场一致)。

### 2026-11-24 第三批排查
- 《Practical Cyber Intelligence》(Wiley 2024, 230 页)为**数字取证(DFIR)**教材,
  属执法取证方向,未收录。
- 《Prime+Probe attack》(Telecom Paris, 37 页)为 ARM TrustZone 侧信道攻击研究
  (跨核缓存时序),属硬件微架构方向,未收录(与 kb/rdp-security.md 级别的
  专业面同理:不在 web 赏金工作流)。
- 《Python Forensics》(Syngress 2014, 347 页)为取证工具开发教材,DFIR 方向,未收录。
- 《Reversing macOS XProtect Remediator》(FFRI, 71 页)为 macOS 反病毒引擎逆向,
  防御产品研究方向(逆向 Apple 安全组件),与赏金无关,未收录。
- 《Robust_LLM_Jailbreaking》(19 页)为**越狱攻击增强论文**(把有害输出评分从 6%
  提到 70%),明确的攻击能力提升研究 — 不收录;防御面已由 OWASP LLM 清单覆盖
  (kb/owasp-llm-top10.md)。越狱类赏金发现按 LLM02/LLM03 的验证标准评估即可。
- 《SS7 Vulnerabilities》(53 页)为电信信令网攻击面(SS7/Diameter、SMS 欺诈),
  电信运营商方向,未收录。

### 2026-11-24 第四批排查
- 《SS7AttackPanel — Yet Another Rising SCAM on Social Media》(9 页)为 SS7 诈骗
  产业分析(2FA 重定向攻击被做成付费攻击面板),电信诈骗方向,未收录
  (与 SS7 材料立场一致)。
- 《Strong your Basics》(24 页)为网络安全面试问答(初中级概念题),学习价值低于
  本知识库现有条目,未收录。
- 《Threat Hunter's Cookbook》(Splunk, 46 页)为威胁狩猎 SPL 配方集,属蓝队/DFIR
  方向,未收录(与取证类材料立场一致)。
- 《Ultimate OSINT and Pentesting Tools 2025》(6 页)为纯图片 PDF 无文字层,未收录
  (与 WAF bypass、Cloud Hacking 同因;如需可 OCR)。
- 《Weaving the Dark Web》(MIT Press 2018, 411 页)为暗网社会学学术专著
  (商业模式/社区文化研究),非技术工作流材料,未收录。

### 2026-11-24 第五批排查
- 《Web Security for Developers》(No Starch 2020, 216 页)为**开发者视角的防御**
  教材(XSS/CSRF/SQLi 的防御实现),内容与 kb/vuln-gotchas.md 的报告侧互补但方向相反,
  且防御细节多数已在各文档的 Remediation 段引用;如需开发向防御参考可另行收录。
- 《WiFi_Hack_MindMap_v1》(1 页)为 WiFi 攻击思维导图(WEP/WPA/WPS/PMKID 破解)。
  WiFi 攻击属物理临近访问方向,与 web 赏金工作流无关,且对他人网络使用违法,
  未收录。
- 《Zero-Knowledge Predicate Proofs》(11 页)为多 agent AI 平台间零知识证明网关的
  学术研究(防提示注入的密码学方案),属前沿密码学方向,概念上与 agentic security
  相关但深度超出工作流需要;要点已由 kb/agentic-cloud-security.md 覆盖(身份即控制面
  /防代理被操纵),未收录。
- 《Web_Hacking_Arsenal》578 页全量收录为 kb/web-hacking-arsenal.md(提炼互补点)。

引用方式:任何 Skill/组件引用知识时写 `kb/<file>#section`,不复制全文,避免内容漂移。
