# Web 安全基础方法论 (kb/web-hacking-basics.md)

> 源:Josh Pauli《The Basics of Web Hacking》(Syngress/Elsevier 2013)章节结构。
> 经典教材,界定了"服务器面 / 应用面 / 用户面"三层攻击面 — 至今仍是报告里
> 组织攻击链的框架。验证细节以 kb/vuln-gotchas.md 为准(此书早于现代平台标准)。

## 三层攻击面
| 层 | 侦察 | 攻击 | 现代对应 |
| --- | --- | --- | --- |
| Web 服务器面 | 端口扫描、指纹 | 服务漏洞利用、维持访问 | 赏金中通常 out-of-scope;报告只报版本暴露类信息 |
| Web 应用面 | 应用侦察、目录/参数发现 | 注入(SQLi/OS 命令)、认证缺陷、路径遍历 | kb/vuln-gotchas.md SQLi/LFI 行 |
| Web 用户面 | 用户侧侦察 | XSS(反射/存储)、CSRF、社工 | XSS/CSRF 行 |

## 章节路线图(学习顺序)
1. Web 应用基础(HTTP/服务器)
2. 服务器面:侦察 → 端口 → 漏洞扫描 → 利用 → 维持访问(**赏金中后两步通常越界**)
3. 应用面侦察与扫描
4. 注入(SQLi、sqlmap、OS 命令、Web shell)— 证明原语即止,不落 webshell 维持
5. 认证与会话(爆破、会话攻击、路径遍历)
6. 用户面(XSS/CSRF/用户侦察)
7. 修复(服务器/应用/用户三面对应)
8. 社区与继续学习

## 与本项目的关系
- 书的"应用面侦察"章节正是本应用流水线覆盖的范围(DNS/HTTP/CT/历史)
- 书的利用章节(sqlmap 自动化、webshell)在赏金语境下必须降级为:
  仅证明漏洞存在(哨兵数据/单条敏感文件),不实际维持访问 — 见 kb/vuln-gotchas.md
  SQLi/Path Traversal 行的"证明原语即止"约束
