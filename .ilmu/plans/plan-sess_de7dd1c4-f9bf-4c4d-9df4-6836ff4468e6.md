# COAI_BugBounty — Full White-Hat Workflow Plan

## Goal
Turn the current mock/surface-only SPA into an end-to-end authorized bug-bounty workflow: **job intake → authorization/scope guard → passive recon → findings assembly → report generation/export**, all local-first, white-hat only (only scan programs the user has authorization for).

## Step 0 — Planning docs (5-build requirement)
Create `devpost/` with `scope.md`, `prd.md`, `spec.md`, `learner-profile.md`, `checklist.md` following the 5-build skill, marked approved based on this plan. Initialize git (currently not a repo) with proper `.gitignore` (exclude secrets, learner profile).

## Step 1 — Real passive recon engine (local backend)
- Add a small Node/Express (or Vite dev-server plugin) backend under `server/` that runs **passive-only** recon: DNS records, HTTP response headers, TLS/cert info, `robots.txt`/`security.txt`, wayback/crt.sh certificate transparency, WHOIS. No active scanning/exploitation.
- Stream results into the existing Pipeline section (replace the random simulation in `src/components/sections/PipelineSection.tsx` with real SSE/polling from the runner).
- Store per-program recon results in the existing `localStorage` data layer (`src/data/programs.ts`), keeping local-first architecture.

## Step 2 — Job intake & authorization guard
- Strengthen program intake (`ProgramsSection.tsx`, `commands.ts`): require scope (in-scope domains), authorization proof field, and out-of-scope list before a program can enter `research`/`approved`.
- Add a scope guard the recon engine checks before every run — refuse to recon any domain not in the approved scope.

## Step 3 — Findings pipeline
- Convert recon output into structured findings (missing security headers, expired certs, exposed emails/keys in passive data, subdomain takeover candidates flagged as *candidates only*).
- Replace hardcoded `src/data/mock.ts` findings with real per-program findings persisted per program.

## Step 4 — Report generation & export
- Extend `ReportComposer.tsx` to generate a full report from real findings: executive summary, scope, methodology (passive recon only), findings with severity (CVSS-ish), evidence, remediation, attestation checkboxes (already exist).
- Add real export: downloadable Markdown + HTML report file per program, plus copy-to-clipboard.

## Step 5 — Find & save white-hat security skills (find-skills request)
- Search GitHub / skills.sh (`npx skills find`, web search) for bug-bounty / recon / pentest-methodology / report-writing agent skills.
- Evaluate quality (installs, source reputation), install useful ones, and save curated `SKILL.md` files into a new project `skills/` folder so both the agent and the app's Skill Paks (`src/chat/skills.ts`) reference real methodologies (OSINT, recon, reporting standards).

## Step 6 — Verification
- Mechanically verify each slice: run the recon backend against an authorized test target, confirm findings persist, confirm report export opens correctly, run `npm run build`.
- Each slice committed to git per the 5-build loop.

## Constraints
- Passive recon only in v1 (no active scanning, no exploitation); the app keeps its human-in-the-loop approval gates. Active tool integration (nuclei/nmap) can be a later opt-in slice if you want it.
- No scanning of any target not explicitly authorized in a program's scope.