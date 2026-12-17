/* CoAi BB Console — local passive recon runner.
   Passive-only: DNS, HTTP headers, TLS cert, robots/security.txt, crt.sh, Wayback.
   Every run passes the scope guard first; out-of-scope targets are refused.

   Start: npm run recon  (port 8787)                                  */
import http from "node:http";
import { checkScope } from "./scope-guard.mjs";
import * as dnsModule from "./recon/dns.mjs";
import * as httpModule from "./recon/http-headers.mjs";
import * as tlsModule from "./recon/tls.mjs";
import * as robotsModule from "./recon/robots.mjs";
import * as crtshModule from "./recon/crtsh.mjs";
import * as waybackModule from "./recon/wayback.mjs";
import * as endpointsModule from "./recon/endpoints.mjs";
import * as verifyModule from "./hunter/verify.mjs";
import * as hypothesisModule from "./hunter/hypothesis.mjs";
import { buildEvidenceFromVerify, validateSealed } from "./hunter/seal.mjs";

const EVIDENCE_SECRET = process.env.EVIDENCE_SECRET || "coai-evidence-secret-change-me";

const PORT = process.env.RECON_PORT || 8799;
const MODULES = [
  { id: "dns", label: "DNS 记录", fn: dnsModule.run },
  { id: "http", label: "HTTP 响应头", fn: httpModule.run },
  { id: "tls", label: "TLS 证书", fn: tlsModule.run },
  { id: "wellknown", label: "robots/security.txt", fn: robotsModule.run },
  { id: "crtsh", label: "证书透明度 (crt.sh)", fn: crtshModule.run },
  { id: "wayback", label: "Wayback 历史", fn: waybackModule.run },
  { id: "endpoints", label: "被动端点发现", fn: endpointsModule.run },
];

function json(res, code, body) {
  res.writeHead(code, { "content-type": "application/json; charset=utf-8", "access-control-allow-origin": "*" });
  res.end(JSON.stringify(body));
}

async function handleRun(req, res) {
  let body = "";
  for await (const chunk of req) body += chunk;
  let payload;
  try {
    payload = JSON.parse(body || "{}");
  } catch {
    return json(res, 400, { error: "请求体不是合法 JSON" });
  }
  const { target, programId, programName } = payload;
  const inScope = Array.isArray(payload.inScope) ? payload.inScope : [];
  const outOfScope = Array.isArray(payload.outOfScope) ? payload.outOfScope : [];

  let check = checkScope(target, inScope, outOfScope);
  // 本地靶场豁免（仅 127.0.0.1/localhost — 授权教学环境）
  const isLocalTarget = /\/\/(127\.0\.0\.1|localhost)(:|\/)/.test(target);
  if (isLocalTarget && !check.ok && check.reason.includes("内网")) {
    check = { ok: true, reason: "local test target (authorized lab)", matchedScope: "local-test-target", host: check.host };
  }
  if (!check.ok) {
    return json(res, 403, { error: "SCOPE_REFUSED", detail: check.reason, host: check.host });
  }

  const targetOrigin = new URL(target).origin;
  const runId = `R-${Date.now().toString(36)}`;
  res.writeHead(200, {
    "content-type": "application/x-ndjson; charset=utf-8",
    "cache-control": "no-cache",
    "access-control-allow-origin": "*",
  });
  const send = (obj) => res.write(JSON.stringify(obj) + "\n");
  send({ type: "start", runId, host: check.host, matchedScope: check.matchedScope, programId, programName, startedAt: new Date().toISOString() });

  for (const mod of MODULES) {
    send({ type: "module_start", module: mod.id, label: mod.label });
    let record;
    try {
      record = await mod.fn(check.host, targetOrigin);
    } catch (e) {
      record = { module: mod.id, ok: false, data: {}, error: e.message };
    }
    send({ type: "record", record });
  }
  send({ type: "end", runId, finishedAt: new Date().toISOString() });
  res.end();
}

const server = http.createServer(async (req, res) => {
  if (req.method === "OPTIONS") {
    res.writeHead(204, {
      "access-control-allow-origin": "*",
      "access-control-allow-methods": "POST, GET, OPTIONS",
      "access-control-allow-headers": "content-type",
    });
    return res.end();
  }
  if (req.method === "GET" && req.url === "/api/health") {
    return json(res, 200, { ok: true, service: "coai-recon-runner", modules: MODULES.map((m) => m.id) });
  }
  if (req.method === "POST" && req.url === "/api/recon/run") {
    return handleRun(req, res).catch((e) => json(res, 500, { error: e.message }));
  }
  // ── Hunter: AI 候选假设生成 ──
  if (req.method === "POST" && req.url === "/api/hunter/hypotheses") {
    let body = "";
    for await (const chunk of req) body += chunk;
    try {
      const { records, target } = JSON.parse(body || "{}");
      if (!Array.isArray(records)) return json(res, 400, { error: "records must be an array" });
      const result = hypothesisModule.generateHypotheses(records);
      return json(res, 200, { ...result, constrainedPrompt: hypothesisModule.buildConstrainedPrompt(result.hypotheses, target || "target") });
    } catch (e) {
      return json(res, 500, { error: e.message });
    }
  }
  // ── Hunter: 单变量验证（人工逐条确认后调用,服务端再过一次 scope guard）──
  if (req.method === "POST" && req.url === "/api/hunter/verify") {
    let body = "";
    for await (const chunk of req) body += chunk;
    try {
      const cfg = JSON.parse(body || "{}");
      const result = await verifyModule.verify(cfg);
      return json(res, 200, result);
    } catch (e) {
      return json(res, 500, { error: e.message });
    }
  }
  // ── Hunter: 验证结果 → EvidenceKit 签封（人工确认后调用）──
  if (req.method === "POST" && req.url === "/api/hunter/seal") {
    let body = "";
    for await (const chunk of req) body += chunk;
    try {
      const { verifyResult, program, operator, confirmed } = JSON.parse(body || "{}");
      // 人工确认门禁：confirmed !== true 直接拒绝（诚实报告原则）
      if (confirmed !== true) {
        return json(res, 403, { error: "HUMAN_CONFIRMATION_REQUIRED: 签封前必须由操作员人工确认验证结果真实" });
      }
      if (!verifyResult || !verifyResult.verdict) {
        return json(res, 400, { error: "verifyResult missing" });
      }
      if (verifyResult.verdict !== "IDOR" && verifyResult.verdict !== "AUTHZ_BYPASS") {
        return json(res, 422, { error: `verdict ${verifyResult.verdict} 不可签封 — 仅 IDOR/AUTHZ_BYPASS 构成 finding` });
      }
      const evidence = buildEvidenceFromVerify(verifyResult, { program, operator, secret: Buffer.from(EVIDENCE_SECRET) });
      const errs = validateSealed(evidence, Buffer.from(EVIDENCE_SECRET));
      if (errs.length) {
        return json(res, 422, { error: "sealed event failed validation", detail: errs });
      }
      return json(res, 200, { sealed: evidence, evidenceId: evidence.evidence_id });
    } catch (e) {
      return json(res, 500, { error: e.message });
    }
  }
  json(res, 404, { error: "not found" });
});

server.listen(PORT, "127.0.0.1", () => {
  console.log(`[coai-recon] passive recon runner on http://127.0.0.1:${PORT}`);
  console.log("[coai-recon] white-hat mode: every target is scope-checked before any request.");
});
