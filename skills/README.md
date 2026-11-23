# Project Skills — 白帽方法论库

Curated white-hat security skills saved into the project so the app's Skill Paks (`src/chat/skills.ts`) and the agent share one methodology library. All are authorization-first: never run against a target outside an approved program scope.

> 项目知识库在 `kb/`(单一知识源):YWH Markdown 语法、报告七段结构、提交前预检、
> 漏洞类 gotchas、被动侦察方法论、合规预签。本目录存放可安装的 SKILL.md 技能包。

| File | Source | Use |
| --- | --- | --- |
| `bounty-recon.SKILL.md` | 26zl/cybersec-toolkit (GitHub, MIT) | Scope-aware recon methodology: passive enumeration, subdomain discovery, asset attribution, content discovery |
| `recon.SKILL.md` | briiirussell/cybersecurity-skills (GitHub) | Structured recon + attack surface map for authorized engagements, with explicit authorization gate |
| `vuln-report-writing.SKILL.md` | curated from public HackerOne/Bugcrowd triager guidance + RFC 9116 | Report structure that triagers accept: title, 5 sections, honest severity, compliance pre-sign |
| `kb/` (知识库) | yeswehack/claude-kit 方法论(GPL-3.0,重构为 kb/ 引用文档)+ 本项目沉淀 | YWH 报告页(`src/data/ywh-report.ts`、`YwhReportPage.tsx`)与预检引擎的引用源 |

## How to add more
1. Search GitHub (`topic:claude-skills security`, "pentest SKILL.md") or skills.sh.
2. Verify source reputation before saving; prefer skills that enforce an authorization check.
3. Save as `skills/<name>.SKILL.md` and reference it from `src/chat/skills.ts` Skill Paks.

## Hard rules (apply to every skill here)
- Only authorized, in-scope targets. The recon runner (`server/scope-guard.mjs`) enforces this mechanically.
- Passive-only in v1; no exploitation, no DoS, no credential stuffing.
- Reports cite only real evidence collected by the pipeline.
