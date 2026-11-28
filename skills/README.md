# Project Skills — 白帽方法论库

Curated white-hat security skills saved into the project so the app's Skill Paks (`src/chat/skills.ts`) and the agent share one methodology library. All are authorization-first: never run against a target outside an approved program scope.

> 项目知识库在 `kb/`(单一知识源):YWH Markdown 语法、报告七段结构、提交前预检、
> 漏洞类 gotchas、被动侦察方法论、合规预签。本目录存放可安装的 SKILL.md 技能包。

| File | Source | Use |
| --- | --- | --- |
| `bounty-recon.SKILL.md` | 26zl/cybersec-toolkit (GitHub, MIT) | Scope-aware recon methodology: passive enumeration, subdomain discovery, asset attribution, content discovery |
| `recon.SKILL.md` | briiirussell/cybersecurity-skills (GitHub) | Structured recon + attack surface map for authorized engagements, with explicit authorization gate |
| `vuln-report-writing.SKILL.md` | curated from public HackerOne/Bugcrowd triager guidance + RFC 9116 | Report structure that triagers accept: title, 5 sections, honest severity, compliance pre-sign |
| `web-pentest.SKILL.md` | briiirussell/cybersecurity-skills (793 installs) | Black/grey-box web pentest: auth bypass, IDOR, session handling, business-logic flaws — authorized targets only |
| `owasp-audit.SKILL.md` | 同上 (835 installs) | Source-code audit against OWASP Top 10:2025 — broken access control (SSRF), security misconfiguration, injection |
| `api-audit.SKILL.md` | 同上 | REST/GraphQL/RPC audit against OWASP API Top 10 (2023): BOLA, broken auth, excessive data exposure |
| `business-logic-testing.SKILL.md` | 同上 | Business-logic flaws & race conditions — the classes scanners can't find |
| `finding-triage.SKILL.md` | 同上 | Triage a finding to a defensible disposition — pairs with kb/triage-checklist.md |
| `secrets-audit.SKILL.md` | 同上 | Leaked secrets in code/git-history/artifacts + secrets-management posture |
| `kb/` (知识库) | yeswehack/claude-kit 方法论(GPL-3.0,重构为 kb/ 引用文档)+ 本项目沉淀 | YWH 报告页(`src/data/ywh-report.ts`、`YwhReportPage.tsx`)与预检引擎的引用源 |

### 选型说明（2026-11-27 检索）
- 来源主库：`briiirussell/cybersecurity-skills`（GitHub）— 全部 41 个技能均内置授权门控，
  与本项目白帽纪律一致；已收录 8 个（含此前的 recon/bounty-recon）。
- `skills.sh` 高安装量替代品（firebase/security-rules-auditor 155K、getsentry/security-review 25K、
  openai/security-best-practices 13.5K）为**防御/开发向**，与赏金工作流方向不符，未收录。
- GitLab 无活跃镜像（search 前五均为 0 star），GitHub 是唯一权威源。
- 低安装量（<100）的 pentest 类技能（webapp-exploit-hunter 31 等）按 find-skills 质量标准排除。

## How to add more
1. Search GitHub (`topic:claude-skills security`, "pentest SKILL.md") or skills.sh.
2. Verify source reputation before saving; prefer skills that enforce an authorization check.
3. Save as `skills/<name>.SKILL.md` and reference it from `src/chat/skills.ts` Skill Paks.

## Hard rules (apply to every skill here)
- Only authorized, in-scope targets. The recon runner (`server/scope-guard.mjs`) enforces this mechanically.
- Passive-only in v1; no exploitation, no DoS, no credential stuffing.
- Reports cite only real evidence collected by the pipeline.
