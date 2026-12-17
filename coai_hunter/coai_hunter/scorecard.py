DIMENSIONS = {
    "reproducibility": 30,
    "impact_clarity": 25,
    "evidence_completeness": 20,
    "remediation_quality": 15,
    "language_quality": 10,
}


def _has(prefix: str, errors: list[str]) -> bool:
    return any(e.startswith(prefix) for e in errors)


def _dim_scores(errors: list[str]) -> dict[str, float]:
    repro = 1.0
    if _has("steps_empty", errors) or _has("steps_too_many", errors) or _has("step_", errors):
        repro -= 0.4
    if _has("payload_vague", errors) or _has("payload_empty", errors):
        repro -= 0.3

    imp = 1.0
    if _has("verified_impact_empty", errors):
        imp -= 0.5
    if _has("unverified_claims_present", errors):
        imp -= 0.3

    ev = 1.0
    if _has("evidence_empty", errors):
        ev -= 0.5
    if _has("evidence_not_sealed", errors):
        ev -= 0.3
    if _has("evidence_not_redacted", errors):
        ev -= 0.4

    rem = 1.0
    if _has("remediation_too_short", errors):
        rem -= 0.6

    lang = 1.0
    if _has("title_missing_marker", errors):
        lang -= 0.4

    return {k: max(0.0, v) for k, v in {
        "reproducibility": repro,
        "impact_clarity": imp,
        "evidence_completeness": ev,
        "remediation_quality": rem,
        "language_quality": lang,
    }.items()}


def score_report(errors: list[str]) -> dict:
    dims = _dim_scores(errors)
    total_w = sum(DIMENSIONS.values())
    weighted = sum(dims[k] * w for k, w in DIMENSIONS.items())
    avg_5 = round(weighted / total_w * 5, 2)
    return {
        "dimension_scores_0_to_1": dims,
        "weighted_score_0_to_5": avg_5,
        "pass": avg_5 >= 4.0,
    }
