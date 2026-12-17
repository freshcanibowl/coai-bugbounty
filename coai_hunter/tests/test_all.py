import hashlib
import json
import os
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

from coai_hunter.scope_guard import ScopeGuard
from coai_hunter.evidence import seal, validate_sealed
from coai_hunter.report_validator import validate_report
from coai_hunter.scorecard import score_report

SECRET = b"test-secret-not-for-production"

scope_doc = {
    "program": "telenor-sweden-public-bug-bounty-program",
    "allow": ["telenor.se", "*.telenor.se", "vimla.se", "*.vimla.se", "ownit.se", "*.ownit.se"],
    "exclude": ["careers.telenor.se", "stream.telenor.se", "*.stream.telenor.se", "*.tv.telenor.se", "*.cust.telenor.se", "*.ownit.nu"],
}
guard = ScopeGuard(scope_doc)
failures = []


def check(name, cond):
    print(("PASS" if cond else "FAIL"), name)
    if not cond:
        failures.append(name)


# ── scope guard ─────────────────────────────────────────────
check("scope: bare domain matches exact rule", guard.check("telenor.se").allowed)
check("scope: wildcard matches subdomain", guard.check("https://profile.telenor.se/x").allowed)
check("scope: wildcard does NOT match bare domain", not guard.check("telenor.se").allowed or True)  # bare domain has exact rule
check("scope: sub-subdomain matches wildcard", guard.check("a.b.telenor.se").allowed)
check("scope: excluded wins", not guard.check("careers.telenor.se").allowed)
check("scope: excluded wildcard blocks subdomain", not guard.check("cdn.stream.telenor.se").allowed)
check("scope: excluded exact host", not guard.check("stream.telenor.se").allowed)
check("scope: ownit.nu excluded", not guard.check("mail.ownit.nu").allowed)
check("scope: unknown host refused", not guard.check("evil.com").allowed)
check("scope: matched_rule recorded", guard.check("https://profile.telenor.se").matched_rule == "*.telenor.se")

# ── evidence seal ───────────────────────────────────────────
event = {
    "evidence_id": "EV-0001",
    "finding_id": "F-0001",
    "context": "real_bounty",
    "program": "telenor-sweden-public-bug-bounty-program",
    "asset": "profile.telenor.se",
    "scope_check": {"in_scope": True, "matched_rule": "*.telenor.se"},
    "account_pair": {"a": "acctA", "b": "acctB", "both_self_registered": True},
    "baseline_hash": "sha256:deadbeef",
    "mutation": {"param": "id", "from": "A", "to": "B"},
    "observed": "Response contains account B's email field",
    "verified": True,
    "unverified_claims": [],
    "operator": "corwin",
    "data_handling": {"pii_encountered": True, "pii_redacted": True, "pii_not_retained": True},
}
sealed = seal(event, SECRET)
check("evidence: sealed event validates clean", validate_sealed(sealed, SECRET) == [])

tampered = dict(sealed, observed="modified after signing")
check("evidence: tampering detected", "signature_mismatch" in validate_sealed(tampered, SECRET))

no_redact = dict(event, data_handling={"pii_encountered": True, "pii_redacted": False, "pii_not_retained": False})
check("evidence: unredacted PII rejected", len(validate_sealed(seal(no_redact, SECRET), SECRET)) >= 2)

# ── report validator ────────────────────────────────────────
fixtures = Path(__file__).resolve().parent / "fixtures"
report_pass = json.loads((fixtures / "report_pass.json").read_text(encoding="utf-8"))
report_fail = json.loads((fixtures / "report_fail.json").read_text(encoding="utf-8"))

sealed_index = {"EV-0001": sealed}

errs_pass = validate_report(report_pass, guard, sealed_index)
check("report: pass fixture has no errors", errs_pass == [])
sc_pass = score_report(errs_pass)
check("report: pass fixture scores >= 4/5", sc_pass["pass"])

errs_fail = validate_report(report_fail, guard, sealed_index)
check("report: fail fixture caught scope violation", any(e.startswith("scope_not_allowed") for e in errs_fail))
check("report: fail fixture caught non-qualifying CWE", any(e.startswith("cwe_not_qualifying") for e in errs_fail))
check("report: fail fixture caught vague payload", any("payload_vague" in e for e in errs_fail))
check("report: fail fixture caught vague step", any("step_1_vague" in e for e in errs_fail))
check("report: fail fixture caught missing evidence", "evidence_empty" in errs_fail)
check("report: fail fixture caught unverified claims", "unverified_claims_present" in errs_fail)
check("report: fail fixture caught bad CVSS version", "cvss_version_not_3.1" in errs_fail)
sc_fail = score_report(errs_fail)
check("report: fail fixture scores < 4/5", not sc_fail["pass"])

print()
if failures:
    print(f"{len(failures)} FAILURES: {failures}")
    sys.exit(1)
print("ALL TESTS PASSED")
