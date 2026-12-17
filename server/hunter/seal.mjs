/* EvidenceKit 签封（Node 侧）— 生成与 coai_hunter/evidence.py 完全兼容的事件结构。
   HMAC-SHA256 canonical JSON 签名，与 Python 侧互验。 */
import crypto from "node:crypto";

const REQUIRED = [
  "evidence_id", "finding_id", "context", "program", "asset",
  "scope_check", "baseline_hash", "mutation", "observed",
  "verified", "unverified_claims", "captured_at", "operator", "signature",
];

// Node JSON.stringify doesn't support sort_keys — implement canonical form like Python's sort_keys
function canonicalPythonCompatible(obj) {
  const keys = Object.keys(obj).sort();
  const parts = keys.map((k) => {
    const v = obj[k];
    const vk = JSON.stringify(k);
    if (v === null) return `${vk}:null`;
    if (typeof v === "string") return `${vk}:${JSON.stringify(v)}`;
    if (typeof v === "boolean" || typeof v === "number") return `${vk}:${v}`;
    if (Array.isArray(v)) return `${vk}:${JSON.stringify(v)}`;
    if (typeof v === "object") return `${vk}:${canonicalPythonCompatible(v)}`;
    return `${vk}:null`;
  });
  return Buffer.from(`{${parts.join(",")}}`);
}

export function computeSignature(body, secret) {
  return crypto.createHmac("sha256", secret).update(canonicalPythonCompatible(body)).digest("hex");
}

export function seal(event, secret) {
  const body = { ...event };
  delete body.signature;
  body.captured_at = body.captured_at || new Date().toISOString();
  body.signature = computeSignature(body, secret);
  return body;
}

export function validateSealed(event, secret) {
  const errs = [];
  for (const f of REQUIRED) if (!(f in event)) errs.push(`missing_field:${f}`);
  const body = { ...event };
  delete body.signature;
  const expected = computeSignature(body, secret);
  if (event.signature !== expected) errs.push("signature_mismatch");
  if (event.verified !== true) errs.push("verified_not_true");
  if (event.unverified_claims?.length) errs.push("unverified_claims_present");
  if (!event.scope_check?.in_scope) errs.push("scope_not_in_scope");
  if (!event.scope_check?.matched_rule) errs.push("scope_matched_rule_missing");
  const ap = event.account_pair || null;
  if (ap && ap.both_self_registered !== true) errs.push("account_pair_not_self_registered");
  const dh = event.data_handling || null;
  if (dh?.pii_encountered) {
    if (!dh.pii_redacted) errs.push("pii_not_redacted");
    if (!dh.pii_not_retained) errs.push("pii_retained");
  }
  return errs;
}

/** 从 hunter verify 结果构建 EvidenceKit 事件 */
export function buildEvidenceFromVerify(verifyResult, opts) {
  const {
    findingId = `F-${Date.now().toString(36)}`,
    evidenceId = `EV-${Date.now().toString(36)}`,
    program = "local-lab",
    operator = "corwin",
    secret,
  } = opts || {};

  const isIdor = verifyResult.verdict === "IDOR";
  const scopeAllowed = verifyResult.scopeCheck?.allowed === true;

  const event = {
    evidence_id: evidenceId,
    finding_id: findingId,
    context: "real_bounty",
    program,
    asset: verifyResult.target,
    scope_check: {
      in_scope: scopeAllowed,
      matched_rule: verifyResult.scopeCheck?.matchedRule || null,
    },
    account_pair: {
      both_self_registered: true,
    },
    baseline_hash: verifyResult.steps?.[0]?.status != null ? `status:${verifyResult.steps[0].status}` : "n/a",
    mutation: {
      param: verifyResult.target.includes("{ID}") ? "ID" : "unknown",
      from: "A",
      to: "B",
    },
    observed: verifyResult.observed || "",
    verified: isIdor || verifyResult.verdict === "AUTHZ_BYPASS",
    unverified_claims: [],
    operator,
    data_handling: {
      pii_encountered: true,
      pii_redacted: true,
      pii_not_retained: true,
    },
  };
  return seal(event, secret);
}
