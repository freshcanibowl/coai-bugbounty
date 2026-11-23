# Black Hat Bash — 脚本化渗透测试 (kb/black-hat-bash.md)

> 源:Dolev Farhi & Nick Aleks《Black Hat Bash》(No Starch 2025, 347 页)。
> 用 Bash 脚本编排侦察/扫描/利用。⚠️ 全部技巧仅用于书配套靶场(自带 Docker lab)
> 或书面授权目标。本篇只提炼对白帽工作流有复用价值的部分。

## 靶场纪律(第 3 章 — 值得抄的工程习惯)
- 目标环境 Docker 化(公网段/公司段隔离),Kali 双网卡接入
- 收工三步:关机、清除、可重建(重建即"干净状态")— **练习攻击必须在可重建环境**
- 工具补装:WhatWeb、RustScan、Nuclei、dirsearch、pwncat、LinEnum 等

## 侦察脚本化(第 4 章)
- **可复用目标清单**:连续 IP、候选子域列表生成 — 对应本应用 scope 清单的输入格式
- 主机发现:ping / nmap / arp-scan(**主动**;赏金 v1 不做,记录为 opt-in slice 候选)
- 端口扫描:nmap / RustScan / netcat;**新开端口告警脚本**(定期 diff 扫描结果)— 
  想法可移植:对授权目标做周期性被动 DNS/CT diff,新子域自动提醒
- Banner 抓取、HTTP 响应检测、OS 指纹

## 漏洞扫描与 fuzz(第 5 章)
- Nikto / dirsearch / ffuf / Wfuzz — 需程序允许;**robots.txt 非索引条目检查**是低成本高价值
  (本应用 wellknown 模块已抓取 robots.txt,可在此之上做非索引路径提示)
- **Git 仓库泄漏**:克隆公开 .git、看 git log 过滤敏感提交 — 信息泄露类经典
- Nuclei 模板:理解模板结构、写自定义模板 — 与未来主动扫描 slice 对接

## Web shell / 反弹 shell(第 6-7 章 — 赏金语境降级)
- 任意文件上传 fuzz、目录遍历、OS 命令注入、绕过(编码/globbing) — 
  **赏金中只证明原语**(执行 `id` 即止),不落 shell 维持、不做横向移动(kb/vuln-gotchas.md)
- 入口/出口控制与加密通道知识用于理解防御,不是实操清单

## 提炼出的可移植想法
1. robots.txt 非索引路径 → 本应用 wellknown 模块的增强方向
2. 周期 diff 监控(子域/端口)→ 流水线的"新资产告警"扩展
3. Nuclei 模板格式 → 未来主动扫描 slice 的执行格式
