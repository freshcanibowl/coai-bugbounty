# Web Hacking Arsenal — 现代 Web 渗透实战 (kb/web-hacking-arsenal.md)

> 源:Rafay Baloch《Web Hacking Arsenal: A Practical Guide to Modern Web Pentesting》
> (CRC Press 2025, 578 页)。作者即发现 PayPal RCE 的知名赏金猎人。
> 578 页全覆盖,本篇提炼与 kb/ 已有文档互补的**高价值技术点**,细节查原书。

## 与已有文档的互补关系
- 认证/授权/SSO 章(第 7 章)是 kb/2fa-bypass.md 与 kb/password-reset-ato.md 的
  **全景上层** — 覆盖 JWT/OAuth/SAML/MFA 全家桶
- 文件系统章(第 6 章)是 kb/file-upload.md 的深化(LFI→RCE 五条路径)
- 逻辑缺陷章(第 8 章)是 kb/vuln-gotchas.md Race 行的实战展开

## 高价值技术点(原书独有)
### CSRF 防御的系统性绕过(第 5 章)
- Referer/Origin 校验的弱 Regex、子域校验绕过、不一致处理
- **SameSite 家族绕过**:Strict(经子域)、Lax(POST 顶导属性)、None —
  "上 SameSite 就安全"是误区;需要子域信任链分析
### LFI→RCE 的五条路径(第 6 章)
Apache 日志、SSH auth 日志、PHP wrappers(php://filter 链)、竞态、日志投毒 —
赏金语境:证明到 LFI 文件读取即止,链路知识用于影响论证
### SSO 攻击面(第 7 章)
- **JWT**:None 算法、弱密钥、算法混淆(kid 注入)
- **OAuth 2.0**:redirect_uri 窃取(精确 vs 子域绕过两种场景)、state 缺失
- **SAML**:响应篡改、签名排除(XML Signature Wrapping)
- **Web Cache Deception**:诱使缓存存储个人化响应 → 缓存路径探测
### 业务逻辑(第 8 章,多数赏金报告的盲区)
钱包余额操纵、交易重复、充值功能滥用、购物车前后置鉴权不一致、
优惠券竞态 — **逻辑缺陷无 payload 可打,只能靠理解业务规则找矛盾**
### 请求走私(第 9 章)
CL.TE / TE.CL 差异解析 — 代理与后端对请求边界的分歧;影响:缓存投毒/
绕过前端控制。多数程序视为严重;测试需谨慎(可能影响其他用户)。

## 报告视角
Baloch 强调:真实赏金贡献来自**组合链**(如 SSRF→元数据→RCE)而非单点 —
单点按 kb/vuln-gotchas.md 评级,组合链在 Impact 段论证放大效应。
