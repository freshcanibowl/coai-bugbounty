---
status: approved
---

# Scope

## The Unique Kernel
A local-first white-hat bug bounty operations console that takes a job/program in, enforces authorization before any action, runs **passive-only** reconnaissance against in-scope targets, turns results into structured findings, and produces a submittable report.

## The POC Boundary
- Single user, single machine; data persists in `localStorage`; recon runs through a local Node backend started alongside the Vite dev server.
- Passive recon only: DNS, HTTP response headers, TLS certificate, `robots.txt`/`security.txt`, crt.sh certificate transparency, wayback snapshots. No port scanning, no exploitation, no active fuzzing.
- One report format (Markdown + HTML export) per program.
- Human-in-the-loop: every stage transition (candidate → research → approved → hunting → reporting) is a manual approval.

## Explicitly Cut
- Active scanning (nuclei/nmap/nikto) — future opt-in slice.
- Multi-user accounts, cloud backend (Supabase), hosted deployment of the runner.
- Subdomain takeover verification (candidates flagged only, never confirmed).
- Program aggregation from platform APIs (HackerOne/Bugcrowd sync).
- LLM chat provider backend (stub stays as-is).
