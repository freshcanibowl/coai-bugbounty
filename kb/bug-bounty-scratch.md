# Bug Bounty 从零开始 (kb/bug-bounty-scratch.md)

> 源:Francisco Javier Santiago Vázquez《Bug Bounty from Scratch》(Packt 2024, 238 页)。
> 全景入门书;本篇提炼与其余 kb/ 文档互补的部分,不重复 gotchas/triage 已覆盖内容。

## 程序选择(第 3 章)
- 公开 vs 私有 vs VDP;主流平台:HackerOne、Bugcrowd、Intigriti、YesWeHack
- 选择标准:scope 宽度、奖励表、历史公开报告数(竞争信号)、响应时间
- 本应用研究池字段(scopeCount/publicReports/environment)即对应这些标准

## 漏洞类型地图(第 5 章)
软件/网络/配置/零日/硬件/社会工程六类。赏金主战场是**软件(web/API)与配置类**;
书中提醒:配置类(弱默认、缺 MFA、暴露敏感目录)常被新手忽略但复现成本低。

## 测试方法论(第 6 章)
侦察 → 漏洞分析 → 利用 → 后渗透 → 报告 → 复测。
作者的经验要点:
- **笔记习惯**:每个目标一份结构化笔记(本应用的程序 notes 字段 + 侦察记录即此)
- **JS 文件也是信息源**:分析前端 JS 找隐藏端点/API key(与 kb/api-security.md 对接)
- **API 分析**优先于页面爬取
- **文件上传是" winning horse"**:高影响、常被错误配置(见 kb/vuln-gotchas.md 无上传类,
  按 RCE 行标准证明 — 沙箱内上传执行是 XSS 非 RCE)

## 工具箱(第 7 章,白帽可用性分级)
- **可直接用于授权目标**:Burp、Nmap(限速)、WhatWeb、sslscan、Google Dorks、Shodan(被动)
- **需程序明确允许**:sqlmap、WPScan、dirsearch、SecLists 爆破、NmapAutomator
- **不建议用于赏金**:Metasploit(实际利用)、Mimikatz(凭据转储)、Shellter
- 侦察自动化与 kb/recon-methodology.md 一致:被动优先

## 与本应用的差异点
书中推荐的主动侦察(nmap/dirsearch/ffuf)是未来 opt-in slice;v1 流水线只做被动。
