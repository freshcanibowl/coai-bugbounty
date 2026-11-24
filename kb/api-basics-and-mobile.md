# API 基础与移动端安全 (kb/api-basics-and-mobile.md)

> 源(2 份):Zapier《An Introduction to APIs》(Brian Cooksey, 免费公开教材, 77 页)+
> Dinesh Shetty《Hacking iOS Applications》(Security Innovation 官方测试指南, 139 页)。
> 前者是 API 概念地基(kb/api-security.md 与 kb/rest-api-hacking.md 的前置),
> 后者是 iOS 移动赏金的入门路径。

## API 概念地基(Zapier 教材)
- 协议(HTTP/REST)、数据格式(JSON/XML)、认证两讲(API key → OAuth 演进)、
  API 设计、实时通信(Webhook)、实现
- 读 API 文档的能力 = 赏金侦察的一半:认证方式决定"我能模拟谁"
- 与 kb/api-security.md 的关系:概念层 → 漏洞层 → 攻击层(rest-api-hacking.md)

## iOS 应用测试指南(Security Innovation)
**实验室搭建**:越狱设备、获取/生成 .IPA、安装到物理设备
**测试面**(与 web 赏金的差异):
| 面 | 要点 |
| --- | --- |
| 本地存储 | plist/UserDefaults/Keychain/CoreData 中的敏感数据(设备在手即可查) |
| 传输安全 | TLS 校验绕过(证书固定)后的流量分析 |
| 客户端逻辑 | 破解/绕过本地校验(越狱态) — **仅自有/授权设备** |
| API 后端 | 与 web API 相同的 BOLA/注入面(kb/api-security.md 全适用) |
| IPC/深度链接 | URL scheme/Universal Links 的劫持面 |

**移动赏金注意**:
- iOS 测试需越狱设备 + 付费开发者账号(或免签方案),门槛高于 web
- 多数 web 程序不含移动端;移动程序单独存在(看 scope 列明 iOS/Android)
- 本应用 v1 流水线(被动 DNS/HTTP)对移动 API 后端同样适用 — app 的 API 域名
  一样可以用 crt.sh/Wayback 发现

## 移动面与 kb/ 的连接
- API 后端 → kb/api-security.md / kb/rest-api-hacking.md 全套适用
- 本地敏感数据发现 → kb/vuln-gotchas.md Info Disclosure 行(存在 ≠ 影响)
