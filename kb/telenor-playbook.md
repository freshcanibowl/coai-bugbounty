# 真实项目作战手册：Telenor Sweden × YesWeHack (kb/telenor-playbook.md)

> 用途：CoAi Bug Hunter 的第一个真实世界校准目标。本文档把靶场能力翻译成该项目的
> "合格/不合格"规则矩阵。scope 以官方页面人工抄录为准（见 coai_hunter/scope.json 结构）。
> 红线：仅 in-scope 资产；自注册测试账号；24h 内独家提交 YesWeHack；UA 追加 `YesWeHack: <用户名>`。

## 1. 项目规则漏斗口（决定研究策略）

### 合格漏洞类型（Qualifying — 能走的路）
RCE、SSTI/SQLi、LFI/RFI/XXE/SSRF（有影响）、XSS、有真实安全影响的 CSRF、
**IDOR**、有真实跨用户影响的 CORS、**横向/纵向权限提升**、**业务逻辑错误**、
暴露密钥/凭证（需可利用 PoC）。

### 不合格（直接关闭 — 不要碰）
无 PoC 的假设性漏洞 · 无利用证明的信息泄露（堆栈/路径/版本号/目录列表）·
无利用路径的暴露 key/token · 用户/账户枚举 · **速率限制/验证码/爆破** ·
**会话管理问题**（缺过期/改密未登出）· 缺安全头 · SSL/TLS 问题 · Self-XSS ·
点击劫持 · 盲 SSRF（仅 DNS pingback）· GraphQL Introspection · 低影响 CSRF ·
内容注入 · SPF/DKIM/DMARC 缺失 · 需 unlikely 用户交互 · MITM/物理 ·
邮件 SMS 轰炸 · 社工 · 30 天内公开的 0-day · CSV 注入 · Tabnabbing。

### 策略结论
速率限制、验证码、会话过期、缺安全头、裸密钥暴露 — **全部无效报告，零投入**。
能走通的路集中在：**IDOR、有真实跨用户影响的 CORS、权限提升、能证明状态/金额
实际变化的业务逻辑**。这与 kb/vuln-gotchas.md 的"IDOR 行"标准完全一致：
双账号 A/B + 证明数据归属变化，缺一即 N/A。

## 2. 靶场能力 → 该项目的迁移映射
| 靶场练的能力 | 可迁移（合格类） | 不可迁移（会被关） |
| --- | --- | --- |
| IDOR（改资源 ID） | ✅ 直接对应 | 只枚举到别人 ID 未证明读到数据 |
| 权限提升 | ✅ 直接对应 | 只看到 UI 差异无 API 层证据 |
| 业务逻辑（价格/状态机） | ✅ 直接对应 | "理论上可以"未实际变更 |
| CORS 配置错误 | ⚠️ 仅当证明真实跨域读取（token/凭证） | 只见 ACAO:* 无凭证暴露路径 |
| 信息泄露 | ❌ 附带可利用 PoC 之外全不合格 | 堆栈/版本号/目录列表 |
| 速率/验证码/会话 | ❌ 明确不合格 | 不要投入任何时间 |

## 3. 研究漏斗（授权范围内，成本递增）
1. **范围核对与被动画像**（零主动探测）：核对 in/out-of-scope → 被动收集
   （公开文档、前端 JS 端点、App 配置）→ 建立"哪些端点涉及用户间数据隔离"的地图
2. **账户对实验**：自建账号 A/B，记录 A 的全部可标识资源 ID → 单变量替换为 B 的
   标识符 → 观察返回体是否含 B 的数据或允许对 B 操作
3. **业务状态机验证**：vimla/ownit 等消费品牌的金额/订单/订阅/优惠券流程 —
   必须证明实际状态或金额变化
4. **CORS 验证**（高门槛）：三条全满足才算合格 — ①ACAO 允许跨域 ②响应体含
   JS 可读的凭证/会话标识 ③可复现的跨域读取路径。缺一条 → NOT_QUALIFYING

## 4. 报告字段（对齐 YesWeHack 元数据要求）
- **Title 格式**：`$BUGTYPE on $SCOPE through $ENDPOINT via $VULNERABLE_PART leads to $IMPACT`
- **必填**：CWE/Bug type、Scope（精确选自官方列表）、Endpoint（方法+路径）、
  Vulnerable part（参数+位置）、Payload（实际替换，如 `id: A→B`）、
  Technical environment、IP used、Steps（编号无跳步 — 跳步是 Critical 缺陷）、
  Evidence（请求/响应脱敏原文、截图 REDACT/OBFUSCATE、测试账号、IP）
- **Impact 双栏**：verified（亲手复现）严格分开 potential（标注 UNVERIFIED）
- **CVSS 3.1 仅 Base**：每个 metric 的 justification 指向一条已验证观察
- **CWE 对照**：IDOR→CWE-639、权限提升→CWE-269/285、业务逻辑→CWE-840

## 5. 提交前检查清单（全自动化的部分见 coai_hunter/）
□ 资产在 in-scope 且不匹配任何 out-of-scope 条目
□ 漏洞类型在 Qualifying 列表，不在不合格清单任何一条上
□ PoC 实际运行过（非"可以构造"）；Steps 无 "..." / "etc." / "适当的值"
□ Impact verified 栏只写亲手观察到的；推测在 potential 栏标注未验证
□ PII 已脱敏；未保留超出证明所需的用户数据
□ 凭证只验证有效性未进一步利用；测试账号自注册，未动他人数据
□ 发现 ≤24h、仅提交 YesWeHack、UA 已追加标识
□ CVSS 每个 metric 指向一条已验证观察
□ 非生产环境可复现的按最低档写，不包装成生产影响

## 6. 失败模式与分支（预先写死，避免情绪化投入）
| 情形 | 处理 |
| --- | --- |
| 7 天 0 条签封 finding | 正常；复盘 parked 清单，不延长 |
| 有 finding 但自检不过 | 修报告生成器，不修 finding |
| 被归"不合格类别" | 规则理解偏差 → 回填 failure-modes，重读 Qualifying |
| 被归"重复" | 竞争正常 → 转向未覆盖资产 |
| 被归"影响不足" | 最常见 → 下一轮优先"数据归属变化"型 finding |
| **拿到第一个 Valid** | **立即停手** → 打包成 case-001（报告+证据链+反馈），
  作为 Fixer 检查项来源与对外报价的唯一样本 |

## 7. 与本仓库工具的对接
- scope 判定：`coai_hunter/coai_hunter/scope_guard.py`（exclude 优先、通配符不匹配裸域、matched_rule 入审计）
- 证据签封：`coai_hunter/coai_hunter/evidence.py`（HMAC-SHA256，data_handling 三字段强制）
- 报告门禁：`coai_hunter/coai_hunter/report_validator.py`（Qualifying CWE 表 + 模糊词 + 双栏 impact + CVSS justification）
- 五维评分：`coai_hunter/coai_hunter/scorecard.py`（≥4/5 才可导出）
- Web 端报告页：`src/data/ywh-report.ts`（七段结构 + triage 判定）与本文档共享同一套诚信原则
