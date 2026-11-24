# OWASP LLM Top 10 (2026) (kb/owasp-llm-top10.md)

> 源:OWASP GenAI Security Project《Top 10 for LLM Applications 2026》(CC BY-SA 4.0, 122 页)。
> ⭐ AI 应用赏金的官方标准分类 — 与 kb/llm2x-attacks.md(学术视角)、
> kb/ai-security.md(教材视角)互补,本篇是**权威清单**。
> 2026 版亮点:用 7,714 条真实事件语料验证从业者投票,"投票 vs 事实"的分歧本身是发现。

## 2026 十项清单
| # | 名称 | 赏金验证角度 |
| --- | --- | --- |
| LLM01 | Prompt Injection | 投票第 1,事件库却跌出前十 — **防御效果**(大厂投入使公开 exploit 少)。表面无处不在(模型读不可信输入的地方),按"假设会被攻破"设计系统 |
| LLM02 | Sensitive Information Disclosure | 系统提示/训练数据/其他用户数据经输出泄露 — 按可达数据证明影响 |
| LLM03 | Excessive Agency | AI 代理权限过宽:能执行的动作没有服务端最小授权 — 双账号对照(kb/vuln-gotchas.md IDOR 行) |
| LLM04 | Supply Chain | 插件/模型权重/RAG 数据源的供应链面 |
| LLM05 | Data and Model Poisoning | 训练/微调数据投毒 — 通常非赏金面,概念理解 |
| LLM06 | Unbounded Consumption | 无限重生成/资源耗尽 — **DoS 类在赏金通常违规**,只报防护缺失 |
| LLM07 | Misinformation | 幻觉/错误信息 — 事件库排位远高于投票排位(最大反差,真正伤害方向) |
| LLM08 | Hidden Context Exposure | 系统 prompt/上下文经隐藏通道暴露 |
| LLM09 | Vector and Embedding Weaknesses | RAG 向量库的跨租户/注入问题 |
| LLM10 | Improper Output Handling | **LLM 输出未处理直接到 sink** — 正是 kb/llm2x-attacks.md 全表的总纲 |

## 项目理念(官方信条,写报告可引用)
> "不要试图构建骗不了的模型;构建**模型被骗时不出事**的系统。"

## 关键洞察:投票与事实的分歧
- Prompt Injection:从业者恐惧第 1,公开事件少 = 防御投入有效,不等于风险低
- Misinformation:投票低、事件高 = 最危险的反差方向
- 对赏金的启示:AI 功能的 bug bounty 可能低估 misinfo 类报告价值;报告时引用
  OWASP 2026 的证据基础提升说服力

## 配套框架(附录 A 映射)
OWASP Agentic Top 10 (ASI)、MITRE ATLAS/ATT&CK、CWE 4.20、NIST AI RMF、AIVSS v0.8
(AI 漏洞评分系统 — AI 类发现的严重度评估可参考 AIVSS 而非强套 CVSS)。

## 与本应用的衔接
- YWH 报告页对 AI 类发现:严重度论证引用本表编号(LLM01-10)+ 对应传统漏洞类的
  gotcha(kb/llm2x-attacks.md 映射表)
- 本应用 Skill Paks 属"防御用 AI" — 输出处理即 LLM10 的防御实践
