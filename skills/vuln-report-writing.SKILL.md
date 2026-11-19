---
name: vuln-report-writing
description: Use when writing a bug bounty or pentest vulnerability report. Produces submissions that triagers accept — title, severity (CVSS), asset, clear reproduction steps, evidence handling, business impact, remediation. Triggers on "write report", "submission", "vulnerability report", "PoC write-up".
---

# Vulnerability Report Writing (curated from public bug bounty standards)

> Adapted from public HackerOne/Bugcrowd triager guidance and RFC 9116 security.txt conventions. White-hat use only: report only what you verified on authorized targets.

## 1. Title — one line a triager can route
`[Severity] Vulnerability type in asset — short effect`
- Good: "High — IDOR in GET /api/v2/invoices/{id} exposes other tenants' invoices"
- Bad: "Found a bug on your site"

## 2. The five fixed sections
1. **Summary** — what the bug is, in ≤3 sentences.
2. **Asset & scope proof** — exact URL/parameter, and where your authorization comes from (program link). Out-of-scope assets are never touched; say so.
3. **Reproduction steps** — numbered, copy-pasteable, minimal. A triager must reproduce in ≤5 minutes. Include exact requests (method, path, headers, body) with secrets masked.
4. **Evidence** — screenshots with MASKED annotations on email/phone/token/amount/account fields; request/response pairs with session cookies and tokens redacted. Never paste full third-party data — describe existence and impact only.
5. **Impact & remediation** — realistic attacker preconditions and business impact; concrete fix (input validation, server-side authorization check, least privilege).

## 3. Severity — justify, don't inflate
Map to CVSS by exploitability × impact: critical 9.0+ (auth bypass, RCE, mass data exposure), high 7.0–8.9 (IDOR with sensitive data, stored XSS on core flow), medium 4.0–6.9 (missing headers with real consequence, logic flaws), low/info 0.0–3.9 (missing hardening without direct impact). If uncertain, state the reasoning and let the triager adjust.

## 4. Compliance pre-sign checklist (all must be true before submit)
- [ ] No PII of researchers or third parties in the report
- [ ] PoC evidence de-identified/masked and marked
- [ ] No business data modified — no-side-effect verification only
- [ ] Discovered credentials only validated, never used further
- [ ] Leaks described, not exported
- [ ] All testing inside declared scope; submitted via the program's official channel

If any box cannot be honestly checked, fix the process before submitting — never fake a report.
