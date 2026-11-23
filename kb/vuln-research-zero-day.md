# From Day Zero to Zero Day — 漏洞研究方法论 (kb/vuln-research-zero-day.md)

> 源:Eugene Lim《From Day Zero to Zero Day》(No Starch 2025 Early Access, 321 页)。
> ⭐ 本批最核心的一本 — 直接讲赏金/漏洞研究的进阶技能:taint 分析、逆向、fuzzing。
> 作者即 HackerOne 社区人物,配 github.com/spaceraccoon/from-day-zero-to-zero-day 代码库。
> 注意:这些是**主动漏洞研究**技能,超出本应用 v1 被动侦察范围 — 学习概念,实操在靶场。

## 三部曲结构
| 部分 | 章节 | 核心技能 |
| --- | --- | --- |
| I 源码分析 | 1-3 | 手工 source/sink 分析 → CodeQL/Semgrep 自动化变体分析 |
| II 逆向工程 | 4-6 | 二进制分类分诊 → source/sink 发现 → 模拟/符号执行混合分析 |
| III Fuzzing | 7-9 | 快速模板 fuzz → AFL++ 覆盖率引导 → 复杂格式全量 fuzz |

## 关键方法论(可直接迁移到赏金流程)
### Sink-to-source 策略(第 1 章)
从危险的 sink(执行点)反向追踪到可控的 source(输入点)比正向扫描更高效 —
web 语境:先看危险操作(文件写入/命令执行/SQL 拼接)再看谁能到达它。
### 代码 ↔ 攻击面映射(第 2 章)
读代码时同步映射"这段逻辑对应线上哪个 URL/参数" — 赏金中把 JS bundle/公开源码
映射到实际端点(与 kb/api-security.md API9 影子资产发现对接)。
### 自动化变体分析(第 3 章)
找到一个漏洞模式后用 CodeQL/Semgrep 查询**同一模式的所有变体** —
赏金中:确认一个 IDOR 后,系统检查同接口族的所有对象类型。

## Fuzzing 部分(第 7-9 章)
- 快速启动:模板化文件/协议 fuzz
- 覆盖率引导:AFL++ + 自写 harness + 性能分析
- **赏金注意**:fuzz 通常被程序禁止或需申报(流量大);Web3/专项项目更常见允许 —
  动手前必须确认 RoE(kb/triage-checklist.md)

## 第 10 章:协同披露与报告
与 kb/ywh-report-structure.md 一致的结论:好的漏洞报告是研究闭环的一半。
流程:确认可复现 → 确认影响边界 → 走程序官方渠道 → 协同披露节奏。

## 与本应用的衔接
- 手工 source/sink 思维可用于人工审阅 JS 文件(2FA 绕过清单的 JS 分析项)
- 自动化变体分析是"发现一个 → 找一串"的杠杆,未来 AI 辅助变体分析 slice 的理论依据
