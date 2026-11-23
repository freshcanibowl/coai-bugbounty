# AI 安全与 AI 威胁面 (kb/ai-threat-landscape.md)

> 源(4 份材料合并,均合法公开物):
> - HiddenLayer《AI Threat Landscape 2025》(55 页行业报告)
> - Anthropic《Risk Report》(RSP 治理框架文档)
> - Kolosnjaji 等《Artificial Intelligence for Cybersecurity》(Packt 2024 教材)
> - Guan 等《AI Agents Enable Adaptive Computer Worms》(多伦多大学/Vector 论文)
> 与 `kb/ai-security.md`(AI/ML 教材视角)互补:本篇聚焦行业威胁面与治理框架。

## HiddenLayer 2025 威胁框架(三部分)
1. **使用 AI 的风险**:网络犯罪效率提升、政治竞选滥用、非预期后果
2. **AI 系统面临的风险**:对抗机器学习攻击、生成式 AI 攻击(提示注入/越狱/数据投毒)、
   供应链安全(开源模型/HuggingFace 权重投毒)— 小模型与开源权重降低门槛同时扩大攻击面
3. **AI 安全的进展**:红队演练演进、防御框架更新(MITRE ATLAS 等)、新立法指引

## Anthropic RSP 风险治理(方法论可借鉴)
- **威胁建模先行**:先定义威胁模型(misalignment 路径)再评估 — 与 bounty 的
  triage 前先读 scope 同构(kb/triage-checklist.md)
- **Claim 结构化论证**:每个风险断言拆成编号 Claim + 逐条论证 + 局限性章节
- **对赏金报告的启示**:影响评估采用"断言→证据→局限"结构,与
  kb/ywh-report-structure.md 的"只写已演示影响"一致

## AI Agent 自适应威胁(2026 论文要点)
- 传统蠕虫靠固定漏洞,WannaCry 打补丁即止;AI agent 蠕虫**运行时生成攻击策略**,
  逐目标定制 — 防御从"补已知洞"变为"抗自适应对手"
- 用被入侵机器跑开源 LLM 维持推理 → 攻击边际成本趋零的结构性不对称
- 集中式安全控制(服务拒绝/限速)对不经商业平台的对手结构性无效
- 论文明示 dual-use,刻意省略操作细节 — 学习威胁模型,不实现

## 防御者的 AI 工具(教材方向,与本应用相关)
《AI for Cybersecurity》方向:异常检测(日志/流量)、恶意软件分类、漏洞预测。
本应用架构即实践:LLM 用于发现草拟与报告预检,但**硬规则是 AI 输出不信任 —
报告只引用流水线真实证据**(防幻觉污染)。

## 赏金实战提示
- AI 产品面测试项见 kb/ai-security.md 表格(提示注入/系统提示泄露/输出 XSS/代理越权)
- 供应链面:程序若用开源模型/插件,投毒类发现走负责任披露给模型方,不是平台报告
