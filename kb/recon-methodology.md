# 被动侦察方法论 (kb/recon-methodology.md)

> 对应本应用流水线(server/recon/ 六模块)。全被动、只触 in-scope。
> 主动延伸(存活探测/指纹/内容发现)仅在程序政策明确允许时,且属未来 slice。

## 模块与产出
| 模块 | 文件 | 产出 | 发现映射 |
| --- | --- | --- | --- |
| DNS | `server/recon/dns.mjs` | A/AAAA/MX/NS/TXT/CNAME | NXDOMAIN/解析异常 |
| HTTP 头 | `server/recon/http-headers.mjs` | 状态码 + 全响应头 | 缺失安全头(HSTS/CSP/nosniff/XFO/Referrer-Policy/Permissions-Policy)、Cookie 无 HttpOnly |
| TLS | `server/recon/tls.mjs` | 证书主体/链/有效期 | 证书 <30 天或过期、链校验失败 |
| wellknown | `server/recon/robots.mjs` | robots.txt、security.txt | 缺 security.txt(RFC 9116) |
| crt.sh | `server/recon/crtsh.mjs` | CT 日志子域去重清单 | 子域规模攻击面提示;未认领子域=接管候选(仅标记,不验证) |
| Wayback | `server/recon/wayback.mjs` | 历史 URL(collapse urlkey) | 敏感历史路径/参数提示 |

## 已知上游缺陷与处置(审查结论 2026-11-24)
- **web.archive.org 504**:上游网关超时,非本端故障。处置:10s 超时 + 失败如实记录
  (`ok:false`),流水线继续;当前未加自动重试 — CDX 对通配查询重试成本高,见待办。
- **crt.sh 间歇 502/连接超时**:已加 3 次重试(间隔 3s);仍失败则记录部分结果。
- 两者失败都不阻塞其它模块 — 单模块失败即"部分失败",报告里如实标注。

## 执行顺序与限速
1. 后端 scope-guard 先行(403 拒绝),通过后逐模块顺序执行(无并发轰炸)。
2. 单请求超时 10s(crt.sh/wayback 15s);每域名同时仅一个 run。
3. UA 标识:`CoAi-BBConsole/1.0 (passive recon; authorized)`。

## 白帽边界
- 不做端口扫描、目录爆破、漏洞利用、凭据填充。
- 子域接管只产出 candidate,必须人工逐个确认后才可入报告。
