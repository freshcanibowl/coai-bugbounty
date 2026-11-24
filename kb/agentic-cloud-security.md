# Agentic AI 云安全 (kb/agentic-cloud-security.md)

> 源:SANS《Securing the Agentic Cloud》(2026 版, 50 页,防御方白皮书)。
> 与 kb/ai-threat-landscape.md / kb/owasp-llm-top10.md 互补:本篇聚焦
> **代理式 AI(Agentic AI)进入企业环境后的防御架构** — 赏金中测试 AI 代理功能时的
> 防御方视角参考。

## 核心转变(前言)
软件不再"按我们写的规则执行" — agent 能自主决策:开工单、查数据库、调 API、
把工作转交给另一个 agent,单工作流几十个决策无人在环。
**不是更快的旧软件,是环境里的新型行为主体。**

## 三个"依然成立但必须扩展"的原则
| 原则 | Agentic 扩展 |
| --- | --- |
| 身份即控制面 | 增长最快的身份是**非人类身份**,数量已远超人类 — agent 身份需要独立生命周期管理 |
| Zero Trust | 必须延伸到"会适应、会委托、可被操纵做未授权事"的行为主体 |
| 最小权限/纵深防御/可观测性 | 重要性只增不减;agent 每个工具调用都是授权检查点 |

## 对赏金的直接映射(测试 AI 代理功能时)
1. **工具调用鉴权**:agent 的每个动作(查库/调 API/发邮件)是否有服务端授权 —
   对应 OWASP LLM03 Excessive Agency(kb/owasp-llm-top10.md)
2. **代理链转交**:agent→agent 委托时权限是否收敛 — 混淆代理人问题
   (kb/llm2x-attacks.md 的 confused deputy)
3. **非人类身份滥用**:能否诱导 agent 用它的身份做用户身份做不到的事
4. **无人在环的决策审计**:agent 自主动作是否可追溯 — 事件响应视角

## 白皮书的使用方式
这是 SANS 防御方白皮书 — 读它是为了:
- 报告 Remediation 段引用防御架构标准(分诊团队熟悉 SANS 语言)
- 理解"AI 代理类发现"在防御者眼里怎么看(什么算可控风险、什么算架构缺陷)
