---
status: approved
mode: fast
---

# Checklist

## Slices

- [x] **1. Passive recon backend + scope guard**
  - Becomes usable: `npm run recon` starts a server that runs passive recon (DNS, headers, TLS, robots, crt.sh, wayback) on an authorized domain and streams NDJSON results.
  - Why now: the kernel — everything downstream consumes these records.
  - PRD ref: Core Journey step 3
  - Spec ref: Components — Recon runner, File Structure server/
  - Build: server/index.mjs, server/scope-guard.mjs, server/recon/*.mjs, `npm run recon` script
  - Verify (mechanical): start server, curl POST /api/recon/run with an in-scope domain → NDJSON records printed; POST with out-of-scope domain → refused with error
  - Learner check: run recon on your authorized target from the terminal and see records stream
  - Commit: "slice 1: passive recon backend with scope guard"

- [x] **2. Pipeline UI on real recon results**
  - Becomes usable: Pipeline section starts real runs against the backend and shows real streamed results persisted per program.
  - Why now: makes slice 1 visible in the app.
  - PRD ref: Core Journey step 3
  - Spec ref: Components — PipelineSection; Data Model Program.recon
  - Build: rewrite PipelineSection.tsx simulation → fetch/NDJSON stream, persist run into programs.ts
  - Verify (mechanical): npm run build passes; run in browser dev server shows real records for the target
  - Learner check: start recon from the Pipeline section and watch live results
  - Commit: "slice 2: pipeline UI streams real recon results"

- [x] **3. Intake authorization guard**
  - Becomes usable: a program cannot reach `approved` without in-scope domains, out-of-scope list, and an authorization statement.
  - Why now: authorization must exist before hunting.
  - PRD ref: Core Journey steps 1–2, acceptance criterion 1
  - Spec ref: Data Model Program.scope
  - Build: ProgramsSection intake form fields + approval validation in programs.ts
  - Verify (mechanical): attempt to approve a program missing scope → blocked; with scope+authorization → approved
  - Learner check: add your program with scope and authorization, approve it
  - Commit: "slice 3: intake requires scope and authorization"

- [x] **4. Findings from recon**
  - Becomes usable: Findings section shows real findings derived from the program's recon records, editable severity.
  - Why now: findings are the report's raw material.
  - PRD ref: Core Journey step 4
  - Spec ref: Components — findings converter; Data Model Finding
  - Build: src/data/findings.ts converter + FindingsSection reads per-program findings
  - Verify (mechanical): run recon → findings list populates with header/TLS/cert-transparency findings, no mock data
  - Learner check: review the findings for your target, adjust a severity
  - Commit: "slice 4: findings derived from real recon records"

- [x] **5. Report generation + export**
  - Becomes usable: report composer builds a full report from real findings and downloads Markdown + HTML.
  - Why now: final deliverable of the journey.
  - PRD ref: Core Journey step 5
  - Spec ref: Components — report.ts, ReportComposer
  - Build: src/data/report.ts (markdown builder), ReportComposer download buttons, prefill from program recon/findings
  - Verify (mechanical): export report → downloaded .md and .html contain the real findings; npm run build passes
  - Learner check: open the exported report for your program
  - Commit: "slice 5: report generation and Markdown/HTML export"

- [x] **6. Curated white-hat skills in project**
  - Becomes usable: skills/ folder contains curated SKILL.md files (recon methodology, bug bounty workflow, report writing), referenced by the app's Skill Paks.
  - Why now: captures methodology after the workflow exists to apply it.
  - PRD ref: What We're Building
  - Spec ref: File Structure skills/
  - Build: search GitHub/skills.sh + web, evaluate, save curated skills, update src/chat/skills.ts references
  - Verify (mechanical): skills/ files exist with real content; build passes
  - Learner check: read the saved skills, confirm they match your workflow
  - Commit: "slice 6: curated white-hat skills saved into project"

## Hands-on Checkpoints
- [x] Early feedback (mechanical verification via backend E2E; user hands-on pending) after slice 2 (pipeline on real data)
- [x] Final review after slice 5/6 (full journey + report)

## Final Review
- [x] Full journey: intake → approve → recon → findings → export works end-to-end

## Code Tour and App Map
- [ ] Wrap-up recorded (pending learner session)

## Revisions
- 2026-12-03: 线上白屏根因修复（useSyncExternalStore getSnapshot 返回新数组导致无限重渲染）→ EMPTY_RUNS/EMPTY_FINDINGS 常量引用；经非 git 临时目录静态上传部署上线；jsdom 渲染测试确认 React 树挂载成功（247KB DOM 无错误）— tools/render-test.mjs。
- 2026-11-24: 接入 YesWeHack claude-kit 方法论 — 新增 kb/ 知识库(6 文档)、YWH 报告页(报告键 RPT-…/附件引用/提交前预检 READY-NEEDS FIXES-DO NOT SUBMIT);修复 wayback 通配查询超时(改普通查询+重试)与 DNS ENODATA 崩溃缺陷;triage 增加损坏输入防护。
- Git found at C:Program FilesGitcmdgit.exe; repo initialized and committed (5c2c279). Original note: (`git: command not found`); commits are deferred until git is available. Install from git-scm.com, then commit per slice message.
