from __future__ import annotations

# YesWeHack 标题格式: "$BUGTYPE on $SCOPE through $ENDPOINT via $VULNERABLE_PART leads to $IMPACT"
TITLE_MARKERS = (" on ", " through ", " via ", " leads to ")

VAGUE_TERMS = [
    "...", "etc.", "etc", "and so on", "appropriate value",
    "a suitable value", "suitable value",
    "适当", "合适", "类似", "修改为合适的值", "根据需要",
]

# Qualifying CWE — 对齐 kb/telenor-playbook.md 的合格漏洞矩阵
QUALIFYING_CWE = {
    "CWE-639",  # IDOR
    "CWE-269",  # improper privilege management
    "CWE-285",  # improper authorization
    "CWE-287",  # improper authentication
    "CWE-840",  # business logic
    "CWE-79",   # XSS (affecting others)
    "CWE-89",   # SQLi
    "CWE-22",   # path traversal
    "CWE-611",  # XXE
    "CWE-918",  # SSRF (with demonstrated impact)
    "CWE-352",  # CSRF (with real impact)
}


def validate_report(report: dict, guard, sealed_evidence: dict) -> list[str]:
    """导出前硬门禁：任一条不通过即拒绝导出。"""
    errs: list[str] = []

    # --- title ---
    title = report.get("title", "")
    for marker in TITLE_MARKERS:
        if marker not in title:
            errs.append(f"title_missing_marker:{marker.strip()}")

    # --- scope ---
    scope = report.get("scope", "")
    dec = guard.check(scope)
    if not dec.allowed:
        errs.append(f"scope_not_allowed:{scope}:{dec.reason}")

    # --- cwe ---
    cwe = report.get("cwe")
    if cwe not in QUALIFYING_CWE:
        errs.append(f"cwe_not_qualifying:{cwe}")

    # --- payload ---
    payload = report.get("payload", "")
    if not payload:
        errs.append("payload_empty")
    for term in VAGUE_TERMS:
        if term.lower() in payload.lower():
            errs.append(f"payload_vague:{term}")

    # --- steps ---
    steps = report.get("steps_to_reproduce", [])
    if not steps:
        errs.append("steps_empty")
    if len(steps) > 5:
        errs.append("steps_too_many")
    for i, s in enumerate(steps, 1):
        for term in VAGUE_TERMS:
            if term.lower() in s.lower():
                errs.append(f"step_{i}_vague:{term}")

    # --- evidence ---
    evs = report.get("evidence", [])
    if not evs:
        errs.append("evidence_empty")
    for e in evs:
        eid = e.get("evidence_id")
        if eid not in sealed_evidence:
            errs.append(f"evidence_not_sealed:{eid}")
        if e.get("redacted") is not True:
            errs.append(f"evidence_not_redacted:{eid}")

    # --- impact ---
    impact = report.get("impact", {})
    if not impact.get("verified"):
        errs.append("verified_impact_empty")
    if impact.get("unverified_claims"):
        errs.append("unverified_claims_present")

    # --- cvss ---
    cvss = report.get("severity_cvss", {})
    if cvss.get("version") != "3.1":
        errs.append("cvss_version_not_3.1")
    if not cvss.get("metric_justification"):
        errs.append("cvss_justification_empty")
    else:
        for metric, just in cvss["metric_justification"].items():
            if not just or len(str(just)) < 8:
                errs.append(f"cvss_justification_thin:{metric}")

    # --- remediation ---
    rem = report.get("remediation", "")
    if not rem or len(rem) < 20:
        errs.append("remediation_too_short")

    # --- environment / ip / accounts ---
    for f in ("environment", "ip_used", "test_accounts"):
        if not report.get(f):
            errs.append(f"missing_field:{f}")

    return errs
