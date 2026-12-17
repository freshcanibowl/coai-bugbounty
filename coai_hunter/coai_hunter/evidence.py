import hashlib
import hmac
import json
from datetime import datetime, timezone

REQUIRED_FIELDS = [
    "evidence_id", "finding_id", "context", "program", "asset",
    "scope_check", "baseline_hash", "mutation", "observed",
    "verified", "unverified_claims", "captured_at", "operator", "signature",
]


def _canonical(obj: dict) -> bytes:
    return json.dumps(obj, sort_keys=True, separators=(",", ":")).encode()


def compute_signature(body: dict, secret: bytes) -> str:
    return hmac.new(secret, _canonical(body), hashlib.sha256).hexdigest()


def seal(event: dict, secret: bytes) -> dict:
    """签封：字段齐全性由 validate_sealed 检查，这里只补时间戳并签名。"""
    body = {k: v for k, v in event.items() if k != "signature"}
    body.setdefault("captured_at", datetime.now(timezone.utc).isoformat())
    body["signature"] = compute_signature(body, secret)
    return body


def validate_sealed(event: dict, secret: bytes) -> list[str]:
    """三层校验：字段齐全 → 签名一致（防篡改）→ 语义合规。"""
    errs = []

    for f in REQUIRED_FIELDS:
        if f not in event:
            errs.append(f"missing_field:{f}")

    sig = event.get("signature")
    body = {k: v for k, v in event.items() if k != "signature"}
    expected = compute_signature(body, secret)
    if sig != expected:
        errs.append("signature_mismatch")

    if event.get("verified") is not True:
        errs.append("verified_not_true")
    if event.get("unverified_claims"):
        errs.append("unverified_claims_present")

    sc = event.get("scope_check", {})
    if not sc.get("in_scope"):
        errs.append("scope_not_in_scope")
    if not sc.get("matched_rule"):
        errs.append("scope_matched_rule_missing")

    ap = event.get("account_pair", {})
    if ap and not ap.get("both_self_registered"):
        errs.append("account_pair_not_self_registered")

    dh = event.get("data_handling", {})
    if dh.get("pii_encountered"):
        if not dh.get("pii_redacted"):
            errs.append("pii_not_redacted")
        if not dh.get("pii_not_retained"):
            errs.append("pii_retained")

    return errs


def load_sealed_evidence_dir(path: str) -> dict[str, dict]:
    """加载签封事件，按 evidence_id 索引。"""
    import glob
    import os
    out = {}
    for f in glob.glob(os.path.join(path, "EV-*.json")):
        with open(f, encoding="utf-8") as fh:
            ev = json.load(fh)
        eid = ev.get("evidence_id")
        if eid:
            out[eid] = ev
    return out
