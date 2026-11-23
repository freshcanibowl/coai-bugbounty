# 提交前分诊预检 (kb/triage-checklist.md)

> 源:yeswehack/claude-kit `triage` skill(GPL-3.0)。扮演严格的高级分诊员,提交前自审。
> 输入:报告草稿 + 程序 scope 页/规则。缺任何一项就问,不凭域名猜 scope。

## 判定
- **READY TO SUBMIT** — 全部通过。
- **NEEDS FIXES** — 有 Major/Minor 问题,可修复。
- **DO NOT SUBMIT** — 出现 Critical,最常见是 scope 违规。

## 输出格式
判定 + 四区:Critical(阻断)/ Major(必须修)/ Minor(清理)/ What's good,每条 问题→修复 配对。

## 检查清单(按序)
1. **Scope** — 资产是否 in-scope;staging/dev 域;收购域;排除的漏洞类
   (self-XSS、缺失头、低影响 CSRF、非敏感页 clickjacking、裸扫描器输出、
   无实际影响的限速);RoE 违规(DoS、大规模 PII、爆破、社工)→ 一律 Critical。
2. **AI-slop** — 套话、编造、无证据泛化 → 按 ai-slop 红旗映射 Critical/Major/Minor。
3. **PoC 质量** — 零背景分诊员能否从零复现。Critical:无可用 PoC、跳步、
   影响未演示(称 SSRF 必须给出自控端点的入站请求)。Major:缺前置条件、
   缺原始请求/载荷、缺预期 vs 实际、缺截图。
4. **类特有 gotchas** — 声称某漏洞类时套用 `kb/vuln-gotchas.md` 对应条目。

## NMI(需要更多信息)缺口
- 草稿或 scope 缺失 → 直接索要,不推断。
- 无法从草稿+材料验证的事实 → 明说"无法验证",禁止编造。

## Scope 灰区
- 灰区资产 = Major → 先取得预批,或在报告加边界说明。
- 严重度超过实际上限 = Major。

## 硬规则
不编造;不替作者重写全文(只列问题);不在脑内无法复现时放行 PoC;不给虚假安心 — 直率优先。
