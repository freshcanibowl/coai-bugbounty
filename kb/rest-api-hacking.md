# RESTful API Hacking (kb/rest-api-hacking.md)

> 源:《API Hacking - RESTful API》讲义。与 `kb/api-security.md`(OWASP API Top 10)互补:
> 本篇是 REST 结构与端点侦察的基础,OWASP 篇是漏洞分类与验证纪律。

## 端点结构侦察
- 端点形态:`/api/3/users`、`/api/v3/customers`、`/api/users`、`/users` — 版本号和根路径命名不统一,穷举时要覆盖多种形态
- Collection(资源集合):`/api/profiles/users`
- Subcollection(资源内子集):`/api/users/{user_id}/settings`
- 文档占位符写法差异:`:customer_id` / `[customer_id]` / `{customer_id}` — 读 API 文档时三种都要搜

## CRUD ↔ HTTP 方法映射
| 操作 | 方法 | 备注 |
| --- | --- | --- |
| Create | POST | |
| Read | GET | |
| Update | POST 或 PUT(PUT 覆盖式) | PUT 覆盖整对象 = Mass Assignment 面(kb/api-security.md API6) |
| Delete | DELETE 或 POST | 部分实现用 POST 承载删除动作 → BFLA 测试点 |

## REST 六约束能(可预测安全控制的线索)
Uniform Interface、Client/Server、Stateless、Cacheable、Layered System、Code on Demand(可选)。
- Stateless 违背(服务端存会话状态)→ 2FA/session 类缺陷的温床(kb/2fa-bypass.md)
- Cacheable 响应未标注 → 敏感数据可能被中间层缓存

## Gateway 与微服务
- Gateway 职责:过滤坏请求、限速、路由到微服务、TLS、负载均衡 → **绕过 Gateway 直达微服务**是经典测试假设(需授权确认架构)
- 微服务:单功能模块化;`/api/v2/{id}` 里的对象级鉴权由各服务自担 → BOLA 主战场
