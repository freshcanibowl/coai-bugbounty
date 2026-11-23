# 漏洞类 Gotchas (kb/vuln-gotchas.md)

> 源:yeswehack/claude-kit `gotchas` skill(GPL-3.0)。每类:最小证据 / 常见 N/A / 夸大陷阱。
> 报告声称某类漏洞时,先对照本表自检,再写 impact。

| 类 | 最小证据 | 常见 N/A | 夸大陷阱 |
| --- | --- | --- | --- |
| XSS | 目标 origin 上 JS 执行(`alert(document.domain)`)+ 注入上下文与类型 | self-XSS;null/data origin `alert(1)`;无 JS 的 HTML 注入 | Cookie HttpOnly 却称会话窃取;无接管 PoC 却称 ATO |
| SQLi | 哨兵数据提取 / 受控延时 `SLEEP(n)` / 布尔 oracle | WAF 拦截;泛化 500 | 无哨兵行却称"整库沦陷";证明原语即止,禁破坏性升级 |
| SSRF | 入站回调日志 + 可达性证明(内网/元数据/localhost/协议) | 仅 DNS 解析;打公网域 | 称元数据访问却无响应体 |
| IDOR/BOLA | 双账号,A 读到 B 资源且见 B 数据 | ID 可猜但访问被拒;公开即设计 | 单个自有资源推批量;不可猜 ID 需 `AC:H` + ID 来源 |
| CSRF | 敏感动作的可用 PoC 页,验证过 SameSite 下仍可 | 登出/搜索 CSRF;缺 token 但不可利用 | 严重度受动作价值封顶 — 可逆操作是 Low |
| RCE | 带内命令输出或 OOB 唯一标记回调 | 栈痕迹/异常行为而无执行 | `id`/`whoami` 即止,禁跳板;沙箱内注入是 XSS 非 RCE |
| SSTI | `{{7*7}}`→`49` + 引擎识别 + 必要时沙箱逃逸 | 字面反射;客户端 eval | 客户端模板求值(Angular/Vue)是 CSTI/XSS 非服务端 RCE |
| XXE | 实体解析出文件内容或 OOB 回调 | 收 DTD 但不解析 | 实体膨胀炸弹是 DoS(违规),不是证明 |
| Open Redirect | 安全相关路径重定向到 hunter 域,最好带影响链 | 非敏感路径;同源 | OAuth token 窃取无可复现 PoC 即理论 — 只报已证(通常 Low) |
| Auth Bypass | 无凭证访问敏感端点/流程 + 机制说明 | 公开即设计 | SPA 壳加载不是绕过 — 要展示受保护数据/动作真的返回 |
| Info Disclosure | 精确位置 + 用已验证调用证明 secret 有效 + 具体可达 | 本就公开的客户端 key(Firebase/pk_);过期凭证 | 存在 ≠ 影响 — 影响是有效 secret 能到达什么 |
| Race Condition | 并发下不变量破坏 + 方法 + 前后持久化状态对比 | 多个 200 而无不变量;幂等重复 | 证据是最终账本/余额而非响应码;报胜率,不放大 burst |
| CORS | Origin 反射 + credentials + 敏感已认证数据 + 可用外泄页 | `ACAO:*` 无凭证;Bearer API;公开数据 | 仅头部反射无凭证读 = N/A |
| Path Traversal/LFI | 目标目录外文件读出 + 内容 + 载荷原文 | 仅报错无读取;目录内文件 | 文件读 ≠ RCE;一个敏感文件即证明,禁批量外泄 |

未列出的类:按 `kb/triage-checklist.md` 的通用 PoC 严谨性执行。
