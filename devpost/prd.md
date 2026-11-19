---
status: approved
---

# PRD — COAI Bug Bounty Console

## What We're Building
A console a white-hat researcher opens when they take on a bug bounty job: record the program and its authorized scope, prove authorization, run passive reconnaissance on in-scope domains, review the findings it produces, and export a professional report to submit to the program.

## Core Journey
1. **Intake** — I add a new bounty program: name, URL, in-scope domains, out-of-scope items, and where my authorization comes from.
2. **Authorize** — I confirm the authorization statement and the program moves to `approved`. Without scope + authorization it cannot be approved.
3. **Recon** — From the pipeline view I start passive recon on an in-scope domain. The scope guard refuses anything not in scope. I watch progress and results stream in.
4. **Findings** — Recon results become structured findings (missing security headers, TLS issues, exposed emails/keys in passive sources, takeover candidates). I review and adjust severity.
5. **Report** — I compose a report from the program's findings (summary, scope, methodology, findings with evidence and remediation, attestations) and export it as Markdown/HTML to submit.

## Acceptance Criteria
- A program without in-scope domains or authorization proof cannot be approved.
- Recon refuses to run against any domain not in the program's approved scope, and says so.
- Recon results persist per program across reloads.
- Findings shown in the findings section come from that program's real recon data (no mocks).
- A report exports as a downloadable Markdown and HTML file containing the real findings.

## Out of Scope
See `scope.md > Explicitly Cut`.
