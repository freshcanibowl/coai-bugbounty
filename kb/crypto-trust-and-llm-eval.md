# 密码学信任侵蚀与 LLM 评估 (kb/crypto-trust-and-llm-eval.md)

> 源(2 份学术材料):Radanliev《AI-Driven Adaptive Adversaries and the Erosion of
> Cryptographic Trust in Public Key Systems》(牛津/J Anal Sci Technol 2026)+
> Aguilar《Evaluating LLMs as a Bridge Between Cyber Threats and Business Risk》
> (2026,本地 LLM 评估研究)。

## 公钥密码信任侵蚀(牛津论文要点)
- 核心矛盾:**算法中心的密码安全模型 vs 运营攻击现实** — 对手不再攻算法本身,
  而是利用**实现层的可观测性**(侧信道、时序、部署缺陷)
- 对赏金的含义:
  1. TLS/证书类发现(kb/recon-methodology.md TLS 模块)的价值不在"算法弱"而在
     "实现错" — 证书链断裂、过期、降级配置
  2. "加密了所以安全"是常见误判;加密实现的使用方式(密钥管理、随机数、
     校验绕过)才是攻击面
  3. AI 加速的自适应对手使"防御补丁循环"不可持续 → 纵深防御与快速响应更关键

## LLM 做 CTI 报告的评估研究(与本应用直接相关)
- 场景:威胁情报报告写给分析师,高管看不懂;人工转写费时 — LLM 桥接
- **关键发现 1:prompt 架构(而非模型能力)是输出质量的主要驱动** —
  印证本应用 Skill Paks 的精心设计比换模型重要
- **关键发现 2:AI 自评分数显著高估质量,人工复核不可替代** —
  印证本应用"LLM 不生成事实、报告只引用真实证据"的硬规则
- 五级 prompt 策略递进测试方法可借鉴:升级 prompt 时用同一语料对比输出质量

## 实践落点
| 场景 | 应用 |
| --- | --- |
| 写报告 Impact 段 | 用 LLM 把技术发现转成业务影响描述(草稿),人工核对后采用 |
| 评估本应用 Skill Pak 改动 | 固定测试语料 + 评分表,升级 prompt 后回归对比 |
| 面向厂商的报告措辞 | 分诊员(技术)与程序经理(业务)两种受众分开措辞 |
