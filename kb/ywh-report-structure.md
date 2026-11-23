# YWH 报告结构 (kb/ywh-report-structure.md)

> 源:yeswehack/claude-kit `write` skill(GPL-3.0)。目标:分诊员易理解、易复现、少来回、少 NMI。

## 七段 body 结构(按序,可省略的仅 Remediation/References)
1. **Description** — 1–3 句事实陈述。不内联 CWE 标签,不写套话。
2. **Vulnerability discovery** — 实验笔记式叙述,包含死胡同(有助于分诊信任)。
3. **Proof of Concept** — 优先原始 HTTP 请求/curl;已脱敏、最小化。
4. **Exploitation** — 原子化编号步骤:前置条件 + 预期 vs 实际。
5. **Impact** — 只写已演示的影响;禁止 "could/may" 推测。
6. **Remediation**(可选)— 只写具体、框架级建议。
7. **References**(可选)— 通常省略;不得只复述 CWE。

## 平台字段(不进 Markdown body)
- Title、Asset、Severity/CVSS 填在 YesWeHack 表单里。
- CVSS 只用 **3.1 Base** 指标;Environmental 留空不动。

## 明确省略的段落
简介/背景、执行摘要、OWASP/CWE 科普、结论、致谢、通用缓解措施 — 一律不写。

## 硬规则
- 只从研究者真实事实起草;缺数据就问,不编造、不填补空白。
- 同一意思给 2–3 个措辞选项供选择。
- 空段落不填充("is this ready?" 交给 triage 预检)。

## Evidence 与 attachment 结合(本应用扩展)
- 侦察/验证证据先上传平台得 `YWH-Rn` 引用,body 中按 `kb/markdown-syntax.md` 引用。
- 本应用导出的报告在 PoC/Evidence 段预留 `{YWH-Rn}` 占位注释。
