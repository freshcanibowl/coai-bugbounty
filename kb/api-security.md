# API 安全渗透测试 (kb/api-security.md)

> 源:Hadi Asemi《A Study on API Security Pentesting》(CalPoly 2023,公开论文)+
> OWASP API Security Top 10。对应授权 API 测试;本应用 v1 被动侦察可直接覆盖其中信息收集面。

## OWASP API Top 10 (2019/2023 对照)
| # | 名称 | 白帽验证要点 |
| --- | --- | --- |
| API1 | BOLA 对象级越权 | 双账号 A/B;遍历对象 ID 前先确认程序允许 |
| API2 | 认证失效 | 令牌弱签名/无过期/算法混淆(JWT none/HS-RS) |
| API3 | 数据过度暴露 | 对比 UI 字段与 API 实际返回;多余字段即证据 |
| API4 | 资源与限速缺失 | 限速探测遵守 RoE;报告防护缺失而非接管结果 |
| API5 | BFLA 功能级越权 | 普通用户调管理员端点;仅观察 403 vs 200 差异 |
| API6 | Mass Assignment | 请求体加 `role:admin` 等字段观察是否被接受(仅自建账号) |
| API7 | 安全配置错误 | CORS 反射、调试端点残留、默认凭证 |
| API8 | 注入 | 与 Web 注入相同原语;API 场景常见于过滤/排序参数 |
| API9 | 资产管理不当 | 影子 API:旧版本(api/v1)、退役域、文档遗漏端点 — **本应用 crt.sh + Wayback 正是发现面** |
| API10 | 日志监控不足 | 难以白帽证明,通常不入报告 |

## 侦察与资产发现(与流水线对接)
1. crt.sh 子域清单 → 推断 api.*/gateway.*/old.* 命名模式
2. Wayback 历史 URL → 淘汰版本路径(`/api/v1/`)与 swagger/json 残留
3. HTTP 头模块 → `x-powered-by`、server 指纹、CORS 反射
4. JS 文件与公开文档(OpenAPI/Swagger)→ 端点清单(人工, 属主动延伸)

## 协议要点
- REST:对象 ID 遍历与 BOLA 为主战场
- SOAP:XXE 面(实体解析证明,禁 DoS 炸弹 — kb/vuln-gotchas.md)
- GraphQL:内省未关闭、字段级越权、批量查询绕过限速

## 测试纪律
- 所有验证用自建账号;对象遍历上限几次即证明原语,不批量
- JWT 测试仅验证签名算法弱点,不伪造他人令牌实际使用
