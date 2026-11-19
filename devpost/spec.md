---
status: approved
---

# Spec

## Components
- **Frontend SPA** (existing): React 18 + Vite 7 + Tailwind 4, sections in `src/components/sections/`, chat command engine in `src/chat/commands.ts`, Skill Paks in `src/chat/skills.ts`.
- **Data layer**: `src/data/programs.ts` — localStorage-backed (`bbp.programs.v1`), stages candidate → research → approved → hunting → reporting → closed.
- **Recon runner** (new): Node HTTP server in `server/` (`server/index.mjs`), started via `npm run recon`. Exposes `POST /api/recon/run` (NDJSON streamed results) and `GET /api/health`. Includes scope guard module `server/scope-guard.mjs`.
- **Recon modules** (`server/recon/`): dns.mjs, http-headers.mjs, tls.mjs, robots.mjs, crtsh.mjs (certificate transparency), wayback.mjs.
- **Findings converter**: `src/data/findings.ts` — maps recon records to structured findings with severity and remediation.
- **Report generator**: `src/data/report.ts` — builds Markdown report; `ReportComposer.tsx` renders preview and triggers Markdown/HTML downloads.

## File Structure
```
server/
  index.mjs          # HTTP server, NDJSON streaming
  scope-guard.mjs    # authorization check, refuses out-of-scope targets
  recon/
    dns.mjs http-headers.mjs tls.mjs robots.mjs crtsh.mjs wayback.mjs
src/
  data/ programs.ts (extended) findings.ts (new) report.ts (new)
  components/sections/ PipelineSection.tsx (real results) ProgramsSection.tsx (intake guard) ReportComposer.tsx (export)
skills/              # curated white-hat SKILL.md files
```

## Data Model
- `Program` gains: `scope: { inScope: string[]; outOfScope: string[] }`, `authorizationProof: string`, `recon: { runs: ReconRun[] }` where `ReconRun = { id, domain, startedAt, finishedAt, records: ReconRecord[] }` and `ReconRecord = { module, ok, data, error }`.
- `Finding = { id, programId, title, severity: 'info'|'low'|'medium'|'high'|'critical', module, evidence, remediation, candidate?: boolean }` persisted in `localStorage["bbp.findings.v1"]`.

## External Services (passive, public-only)
- DNS resolution (Node `dns` module), HTTP HEAD/GET of the target root (single request), crt.sh API, Wayback CDX API. No credentials. Rate-limited to one run per domain at a time.

## Failure Modes
- Target unreachable / DNS NXDOMAIN → record with `ok:false`, pipeline continues, run finishes.
- crt.sh/wayback timeouts (10s) → partial results recorded.
- Scope violation → run refuses with explicit error, nothing is contacted.
- Backend not running → Pipeline section shows "recon runner offline" with the start command.

## Where It Runs and How Someone Tries It
- `npm install`, then `npm run dev` (frontend) and `npm run recon` (backend, port 8787) in a second terminal. Open the app, add a program with an in-scope domain you are authorized to test, approve it, start recon from the Pipeline section, review findings, export the report.
