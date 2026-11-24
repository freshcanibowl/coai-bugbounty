# HackerOne 提交流程 (kb/hackerone-submission.md)

> 源:HackerOne 官方帮助文档(提交方法/报告要素/严重度评估/PoC 标准/提交流程)。
> 与 `kb/ywh-report-structure.md`(YesWeHack)互补:平台不同,字段与流程不同;
> 共同的底座是 `kb/triage-checklist.md` 与 `kb/vuln-gotchas.md`。

## 提交入口
- 平台路径:程序 security page → 蓝色 **Submit Report** 按钮 → 填提交表单
- 不满足平台 signal 要求时:许多程序官网提供嵌入式提交表单,仍可提交
- 可匿名提交

## 报告六要素(HackerOne 表单字段)
1. **Title** — 清晰简练的漏洞一句话总结
2. **Vulnerability Information** — 详细描述 + 复现步骤
3. **Impact** — 该漏洞被利用后实际会发生什么
4. **Severity Rating** — 你自己的严重度评估
5. **Weakness Type** — CWE 编号(如适用)
6. **Attachments** — 截图/日志/PoC 文件等证据

## 严重度评估方法(平台版,与 CVSS 对齐)
四个考量因子:
1. **攻击向量**:网络可达(易)vs 需本地访问(难)
2. **利用者门槛**:无需认证 = 更高;需管理员权限 = 更低
3. **实际能力**:机密性(读敏感数据)/完整性(改删数据)/可用性(打瘫)/任意代码执行(critical)
4. **用户交互**:无需交互 = 更高;需点击 = 更低

档位:
| 档 | 典型情形 |
| --- | --- |
| Critical | RCE、认证绕过、完全系统接管 |
| High | 大量数据暴露、核心功能破坏、最小交互 |
| Medium | 受限的数据暴露、需交互或特殊权限 |
| Low | 影响有限、需特定条件、非关键功能 |
| None | 无实际影响的理论漏洞 |

原则:**诚实评估 + 在报告里写清推理**;分诊团队会复核并可能调整,不必过度纠结 CVSS 细节。

## PoC 标准(与 kb/ywh-report-structure.md 第三节同源)
**要包含**:
- 清晰复现步骤:URL、参数、payload、时序、环境准备、前置条件
- 利用证据:before/after 截图、相关日志、证明缺陷的非预期结果
- 最小可用示例:示例/哑数据(不用真实用户数据)、够证明即可、拒绝多余复杂度
- 测试上下文:浏览器/OS/软件版本、你的用户角色与权限级别、特殊配置

**不要包含**:
- 真实用户的 PII
- 可被规模化滥用的自动化攻击工具
- 完整武器化利用链
- 敏感凭据/API key

> 平衡点:证明漏洞真实存在,但不交付"开箱即用武器"。清晰复现步骤 > 复杂自动化 —
> 前者展示你对漏洞的深层理解。

## 提交后流程(Post-Submission)
1. **初审**:安全团队验证真实性、评估严重度(数天~两周,视工作量)
2. **沟通**:可能有追问 — 及时、专业地回复
3. **复现验证**:复现步骤越清晰,验证越快
4. **分诊排期**:Critical 立即处理,低危排队
5. **状态更新**:平台全程通知(investigating/triaged/escalated)
6. **解决与披露**:修复后通知;部分程序此时发放赏金;可能要求短暂 embargo
7. **时间预期**:多数组织目标 90 天内修复(视严重度与复杂度浮动)

## 责任披露红线(两平台通用)
- 修复前不公开披露(coordinated disclosure)
- 提交前先看该程序 Hacktivity 上的历史公开报告 — 了解这个团队期望的细节水平
- 语气专业尊重,尤其来回沟通时
- 目标:让组织尽可能容易地**理解、验证、修复**,且不置用户于风险

## 与本应用的对接
- YWH 报告页(`YwhReportPage.tsx`)生成的七段结构适用于 YesWeHack;
  投 HackerOne 时同一份真实发现按本表六字段重排:Title/VulnInfo/Impact/Severity/CWE/Attachments
- HackerOne 用 **CWE 编号**字段而 YWH 不要求 → 发现可补一个 CWE 映射
  (由 kb/vuln-gotchas.md 的漏洞类直接对应)
- 90 天披露周期与修复建议段(kb/compliance.md)配合:embargo 期内不公开
