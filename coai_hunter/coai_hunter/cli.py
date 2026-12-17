import argparse
import json
import sys
from pathlib import Path

from .scope_guard import ScopeGuard
from .evidence import validate_sealed, load_sealed_evidence_dir
from .report_validator import validate_report
from .scorecard import score_report


def _load_report(path: str) -> dict:
    if path.endswith(".json"):
        with open(path, encoding="utf-8") as f:
            return json.load(f)
    try:
        import yaml
    except ImportError:
        sys.exit("YAML reports require: pip install pyyaml (or use .json)")
    with open(path, encoding="utf-8") as f:
        return yaml.safe_load(f)


def cmd_scope(args):
    doc = json.load(open(args.scope, encoding="utf-8"))
    guard = ScopeGuard(doc)
    dec = guard.check(args.target)
    print(json.dumps({
        "target": args.target,
        "allowed": dec.allowed,
        "matched_rule": dec.matched_rule,
        "reason": dec.reason,
    }, indent=2))
    sys.exit(0 if dec.allowed else 1)


def cmd_report(args):
    scope_doc = json.load(open(args.scope, encoding="utf-8"))
    guard = ScopeGuard(scope_doc)
    sealed = load_sealed_evidence_dir(args.evidence_dir)
    report = _load_report(args.report)

    # 引用的签封证据本身也要过签名校验
    secret = Path(args.key).read_bytes()
    sig_errs = []
    for e in report.get("evidence", []):
        eid = e.get("evidence_id")
        ev = sealed.get(eid)
        if ev:
            sig_errs.extend(f"evidence:{eid}:{x}" for x in validate_sealed(ev, secret))

    errs = validate_report(report, guard, sealed) + sig_errs
    sc = score_report(errs)

    out = {
        "report": args.report,
        "errors": errs,
        "scorecard": sc,
        "verdict": "PASS" if not errs and sc["pass"] else "REJECT",
    }
    print(json.dumps(out, indent=2, ensure_ascii=False))
    sys.exit(0 if out["verdict"] == "PASS" else 2)


def main():
    p = argparse.ArgumentParser(prog="coai-hunter")
    sub = p.add_subparsers(dest="cmd", required=True)

    s = sub.add_parser("scope")
    s.add_argument("--scope", required=True)
    s.add_argument("--target", required=True)
    s.set_defaults(func=cmd_scope)

    r = sub.add_parser("validate-report")
    r.add_argument("--scope", required=True)
    r.add_argument("--report", required=True)
    r.add_argument("--evidence-dir", required=True)
    r.add_argument("--key", required=True)
    r.set_defaults(func=cmd_report)

    args = p.parse_args()
    args.func(args)


if __name__ == "__main__":
    main()
