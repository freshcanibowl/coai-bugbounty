# LLM 辅助安全工作流 (kb/llm-assisted-security.md)

> 源(2 份):Qammar 等《Chatbots to ChatGPT in a Cybersecurity Space》(IEEE 论文)+
> Oliver Theobald《ChatGPT Prompts Book》(2024)。与 kb/ai-security.md / kb/ai-threat-landscape.md
> 互补:本篇聚焦"如何用 LLM 做安全工作 + 提示工程纪律"。

## LLM 在安全中的双面性(IEEE 论文)
**风险面**(攻击者滥用):生成恶意代码、钓鱼邮件、免杀宏、LOLBIN 滥用 — 
论文的立场是理解滥用模式以构建防御。**防御面**:
- 漏洞解释与分类辅助
- 日志/告警摘要
- 报告草拟与改写 — 本应用 Skill Paks + YWH 报告页即此模式

## 对 AI 产品做安全测试时的提示注入模型(承接 IEEE 分析)
- Chatbot/LLM 应用的攻击面:训练数据污染、提示注入、越狱、间接注入(经由
  检索内容/RAG 文档)、插件/工具调用越权
- 验证标准沿用 kb/ai-security.md:证明泄露了什么/执行了什么,不证明"能对话"

## 提示工程纪律(从 Theobald 书提炼,用于本应用的 Skill Paks)
1. **角色提示(Role Prompting)**:给 LLM 明确角色 — 本应用 Skill Pak 的
   `# Role: 网络安全环境审计专家` 即此模式
2. **精确 > 冗长**:prompt 要求结构化输出(分节/编号)而非长散文
3. **Few-shot 示例**:给 1-2 个理想输出样例,稳定性显著提升
4. **训练 prompts**:让模型先复述任务理解再执行 — 可用于降低幻觉

## 本应用落地的硬规则(防幻觉污染报告)
- LLM 只做:整理、改写、按模板填空 — **不生成事实**
- 报告只引用流水线真实证据(kb/ywh-report-structure.md:缺数据就问,不填补)
- AI 生成的验证建议必须人工复现后才可写入报告(kb/triage-checklist.md:不替作者重写)
