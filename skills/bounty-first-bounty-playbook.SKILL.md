---
name: bounty-first-bounty-playbook
description: "授权优先的第一笔赏金路径：program 筛选、披露审查、低风险验证、误报判定与报告收口。"
risk: low
source: community
license: MIT
depends_on: [bounty-fullstack, bounty-strategy-bgh]
---

> AUTHORIZED USE ONLY. 本技能只做筛选、评估和方法论指导，不执行主动探测。

# Bounty First-Bounty Playbook

## 目标与产出

帮助研究者从候选 program 走到第一份可提交报告。标准产出：`shortlist.yaml`、`program_review.md`、`test_plan.md`、`report_draft.md`。

## Program 筛选与审查

优先 public、付费、最低赏金约 $500、披露量约 20–80、近 30–60 天有活动、triage 通常少于 2 周且包含 Web 或 API 的 program。阅读每个候选的 10–15 条最近披露，记录漏洞类型、严重度、赏金、响应速度、scope 清晰度和研究者构成。六维各 1–5 分：攻击面、漏洞类型、研究者多样性、最近活动、响应速度、中等赏金竞争力；24–30 为 Tier 1，18–23 为 Tier 2，低于 18 为 Tier 3。

## 低风险测试计划

先映射表单、API、参数、上传、搜索、认证和错误处理，再按认证/授权、输入验证、API、业务逻辑、信息泄露排序。只提出授权 scope 内的单变量验证和明确停止条件；不得生成批量扫描、凭据填充、DoS、破坏性操作或绕过审批的指令。

## 误报判定与报告

可疑行为必须稳定复现至少 3 次；确认数据或动作不属于当前身份；排除客户端/UI问题；核对 scope、政策和重复报告；明确 Expected 与 Actual 的差异并绑定真实影响。报告必须包含具体标题、摘要、精确复现步骤、Expected/Actual、Impact、最小化 PoC 和修复建议。只有真实、去敏、在 scope 内的证据才能进入 `report_draft.md`。

## 时间与安全边界

关键闭环未完成时不切换 program；约 20–25 小时仍无可疑行为且闭环已完成时，记录证据后再切换并复用模板。疑似漏洞立即停止自动化深入利用并请求人工复核；不夸大影响、不提交理论漏洞、不触碰真实资金或他人账户。scope、禁止项和速率限制始终优先。
