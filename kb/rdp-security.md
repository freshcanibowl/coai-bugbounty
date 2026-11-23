# RDP 攻击与防御 (kb/rdp-security.md)

> 源:Adrian Vollmer (SySS GmbH)《Attacking RDP — How to Eavesdrop on Poorly Secured RDP
> Connections》(2017,授权渗透测试论文)。⭐ 全文适用前提:仅对自有/授权系统;
> 论文自述"未经授权使用将触犯法律"。

## 核心发现
管理员日常用 RDP 连高权限账户(甚至 Domain Controller),凭据经 RDP 传输;
若环境普遍忽略 TLS 证书警告,用户将无法识别真正的 MitM。

## 攻击原理(理解层面)
- RDP 会话协商后若降级/配置不当,凭据可被中间人嗅探
- 涉及:公钥/对称加密(RSA/RC4)、SSL、x509 证书链、TCP 层理解
- 经典工具 Cain(已过时);论文用 Python 自研重放全流程

## 防御清单(赏金/报告视角)
1. **强制 NLA(Network Level Authentication)** — 认证前完成 TLS 握手
2. **启用 TLS 层并校验证书** — 忽略证书警告的环境无法发现真 MitM
3. 限制 RDP 暴露面(不上公网;走 VPN/堡垒机)
4. 高权限账户与普通账户分开使用(避免凭据经低安全连接传输)

## 赏金语境
- RDP 面(3389)在 web bounty 中几乎总是 out-of-scope — 本应用不做端口扫描是对的
- 相关可报告项:公网暴露 RDP 的信息泄露类(需程序明确纳入)
- 防御侧报告可引用本文结论:证书警告疲劳 = MitM 无法被识别
