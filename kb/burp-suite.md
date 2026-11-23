# Burp Suite 使用笔记 (kb/burp-suite.md)

> 源:《Burp Suite: Dashboard》系列讲义(公开教学材料)。社区版功能为主。
> 主动扫描类功能(crawl/audit)仅可用于程序政策明确允许的目标 — 多数程序禁止自动扫描,
> 默认仅将 Burp 用作被动代理观察。

## Dashboard 组件
- **Event log**:抓不到包/解码异常时先看这里(扩展报错也在这)
- **Scans 三种类型**:
  1. Crawl — 仅爬取发现 URL,不做审计
  2. Crawl and audit — 爬取 + 静态/动态分析(主动,需授权)
  3. Audit selected items — 对 sitemap 选中项审计(主动,需授权)
- **Scan configurations**:规则组合(如"全部审计但跳过 JS 分析""爬取限 30 分钟")
- **Protocol settings**:HTTP/HTTPS 测试范围
- **Resource pool**:限速配置 — 必须按程序要求设置(如 20 req/s)
- **Application login**:托管会话供扫描器使用
- **Issue activity / Advisory**:发现汇总

## 与本项目工作流的关系
- 本应用 v1 被动侦察可替代 Burp 的信息收集面(DNS/CT/响应头/历史 URL)
- Burp 的价值在**人工验证阶段**:Repeater 逐请求验证 2FA/IDOR 假设
  (对应 kb/2fa-bypass.md 的双账号流程),而非自动扫描
- 每个验证请求对应报告 PoC 的原始 HTTP(kb/ywh-report-structure.md 第三节)

## 白帽使用守则
1. 主动 crawl/audit 前确认程序政策允许自动扫描
2. Resource pool 限速设为程序要求值
3. 不对 out-of-scope 域配置任何扫描
