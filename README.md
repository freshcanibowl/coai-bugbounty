# CoAi Bug Bounty Console

白帽专用的 Bug Bounty 工作台：**job 输入 → 授权门控 → 被动侦察 → 真实发现 → YWH 报告导出**。

> ⚠️ White-hat only. 本工具内建 scope guard：拒绝一切未授权目标。
> 仅对你已获授权（bug bounty program scope / 书面许可）的资产使用。

## 在线版本
**https://coai-bugbounty.vercel.app** — 前端完整可用（程序管理/发现队列/报告生成导出）。
侦察后端只监听本地 127.0.0.1,在线版 Pipeline 需本地运行 `npm run recon` 后使用。

## 核心旅程
1. **Intake** — 录入程序：in-scope 清单、out-of-scope 清单、授权证明（缺一不可进入"已批准"）
2. **Recon** — 本地被动侦察后端（6 模块）：DNS、HTTP 安全头、TLS 证书、robots/security.txt、crt.sh 证书透明度、Wayback 历史。每次运行先经 scope guard 校验，范围外目标 403 拒绝
3. **Findings** — 侦察记录自动转为结构化发现（缺失安全头/证书即将过期/子域攻击面提示等，带严重度/证据/修复建议）
4. **YWH 报告页** — 一条发现一键生成报告（报告键 `RPT-…`），YesWeHack 七段结构 + 附件引用语法 + 提交前三档预检（READY / NEEDS FIXES / DO NOT SUBMIT），另支持 HackerOne 六字段格式（见 `kb/hackerone-submission.md`）
5. **导出** — Markdown / HTML 报告下载

## 运行
```bash
npm install
npm run dev      # 前端 (Vite)
npm run recon    # 侦察后端 (127.0.0.1:8799) — 终端 2
```
打开应用 → 新增程序（填 scope + 授权证明）→ 批准 → Pipeline 开始侦察 → Findings 审阅 → "YWH 报告" → 预检通过后导出。

## 目录
```
server/          被动侦察后端 + scope guard（server/scope-guard.mjs）
coai_hunter/     Python 治理层：scope 判定 / 证据签封 / 报告硬门禁 / 五维评分（真实 bounty 校准）
src/data/        programs（研究池）/ findings（发现队列）/ ywh-report（报告生成+预检）
kb/              白帽知识库（33 篇：双平台提交规范、14 类 gotchas、AI 面、真实项目作战手册）
skills/          可安装技能包（bounty-recon / recon / vuln-report-writing）
devpost/         规划文档（scope → prd → spec → checklist）
tools/           PDF 知识库摄取工具 + 隐私审计脚本
```

## 设计原则
- **Passive-only v1**：侦察只做被动只读请求；端口扫描/爆破/利用不在范围内
- **Local-first**：全部数据在浏览器 localStorage；侦察后端只监听 127.0.0.1
- **人在回路**：每个阶段流转是手动批准；AI 只整理不生成事实（报告只引用真实证据）
- 授权证明、scope 完整性由代码强制（`trySetProgramStage` 门控），不是靠自觉

## 知识库
`kb/README.md` 是索引。核心链条：
- 提交：`kb/ywh-report-structure.md`（YWH 七段）+ `kb/hackerone-submission.md`（H1 六字段）
- 预检：`kb/triage-checklist.md`（READY/NEEDS FIXES/DO NOT SUBMIT）+ `kb/vuln-gotchas.md`（14 类漏洞的最低证据标准）
- 方法论：`kb/vuln-research-zero-day.md`（taint/变体分析/fuzzing）→ `kb/bug-bounty-scratch.md` → `kb/web-hacking-101.md`

## License
代码 MIT；`kb/` 内容为公开资料整理笔记，原始来源见各文件头部与 `skills/README.md`。
