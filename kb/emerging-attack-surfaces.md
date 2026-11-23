# 新兴攻击面与 AI 辅助研究 (kb/emerging-attack-surfaces.md)

> 源(3 份):UCR《Beyond the Horizon: Uncovering Hosts and Services Behind Misconfigured
> Firewalls》(NDSS 级测量论文)+ SANS/RSAC《Five Most Dangerous New Attack Techniques 2025》
> + Al-Sinani & Mitchell《AI-Augmented Ethical Hacking》(Linux 提权实验研究)。

## 防火墙误配置暴露内网服务(UCR 论文)
- 发现:特定**源端口**的防火墙规则缺陷让本应不可达的内网服务暴露公网 —
  测量发现 IPv4 空间超过 200 万个"额外可见"服务,横跨 15,837 个 AS
- 对赏金:少数程序把防火墙后的服务纳入 scope;**发现这类服务本身在多数程序
  属于侦察越界**(主动扫描内网) — 概念学习,不实操
- 防御报告角度:防火墙规则应按服务白名单,而非按源端口宽松放行

## SANS 2025 五大危险攻击技术(防御视角的行业风向标)
RSAC keynote 每年更新 — 用于保持"新攻击面"意识(如 AI 相关攻击、供应链)。
对赏金的作用:新攻击面 = 新的 program scope 类别;关注头部厂商何时把
AI 功能/新平台纳入 bounty scope。

## AI 辅助 Ethical Hacking 实验(101 页)
- 场景:受控虚拟环境,Linux 手工利用与提权
- 发现:GenAI 擅长**识别潜在攻击向量 + 从复杂输出解析敏感信息**(提权侦察);
  效率提升明显
- 伦理顾虑(论文原文):数据隐私、意外发现漏洞、误用风险 —
  与本应用硬规则一致:**AI 输出不信任,人工验证后才可采用**
- 赏金语境:Linux 提权不在 web bounty 范围;该论文对"AI 当解析助手"模式的
  有效性给出了实证支持

## 主题连接
| 论文 | 对 kb/ 的补充 |
| --- | --- |
| UCR 防火墙 | kb/recon-methodology.md 的边界说明(为什么不做端口扫描) |
| SANS 五大 | 行业新攻击面雷达(与 kb/ai-threat-landscape.md 对接) |
| GenAI EthHack | kb/llm-assisted-security.md 的实证支撑 |
