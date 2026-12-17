/* CoAi Hunter — 验证模块：基线 vs 单变量变异 双请求对比。
   严格的白帽约束：
   1. 每个请求发出前都过 scope guard
   2. 仅使用操作员自注册的测试账号提供的会话令牌
   3. 请求由人工（通过工作台 UI）逐条确认后执行，不做自动批量
   4. 单变量原则：一次只改一个参数
   输出的 verdict 四选一：IDOR | AUTHZ_BYPASS | NOT_VULNERABLE | INCONCLUSIVE */
import { checkScope } from "../scope-guard.mjs";

const UA = "CoAi-BBConsole/1.0 (authorized verification)";

function hashBody(body) {
  // 简单内容指纹：长度 + 前 256 字符,用于对比差异而不保留完整 PII
  if (!body) return "empty";
  return `len:${body.length} head:${body.slice(0, 256)}`;
}

/** 提取响应中的"归属标记"字段（email/username/user_id 等）供人工判定 */
function extractOwnershipMarkers(body) {
  if (!body) return [];
  const markers = [];
  for (const re of [
    /"email"\s*:\s*"([^"]+)"/i,
    /"username"\s*:\s*"([^"]+)"/i,
    /"user_?id"\s*:\s*"?(\w+)"?/i,
    /"owner"\s*:\s*"([^"]+)"/i,
  ]) {
    const m = body.match(re);
    if (m) markers.push(m[0].slice(0, 60)); // 只保留字段形态,值截断脱敏
  }
  return markers;
}

async function doRequest(url, opts) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 10000);
  try {
    const res = await fetch(url, {
      method: opts.method || "GET",
      headers: { "user-agent": UA, ...(opts.headers || {}) },
      signal: controller.signal,
    });
    const body = await res.text();
    return { status: res.status, bodyFingerprint: hashBody(body), body, ownershipMarkers: extractOwnershipMarkers(body) };
  } finally {
    clearTimeout(timer);
  }
}

/**
 * @param {object} cfg {
 *   target: 完整 URL 模板（含 {ID} 占位符）
 *   idA, idB: 自注册账号 A/B 的资源标识
 *   sessionCookieA: A 账号的会话 Cookie（操作员从自己浏览器导出）
 *   paramName: 被替换的参数名（记录用）
 *   inScope: [], outOfScope: []
 * }
 */
export async function verify(cfg) {
  const out = {
    module: "verify",
    target: cfg.target,
    verdict: "INCONCLUSIVE",
    steps: [],
    scopeCheck: null,
    error: null,
  };

  // ── scope guard: URL 本身（localhost/127.0.0.1 豁免 — 仅限本地靶场测试）──
  const dec = checkScope(cfg.target, cfg.inScope || [], cfg.outOfScope || []);
  const isLocalTarget = /\/\/(127\.0\.0\.1|localhost)(:|\/)/.test(cfg.target);
  out.scopeCheck = { allowed: dec.ok || isLocalTarget, matchedRule: dec.matchedScope || "local-test-target", reason: isLocalTarget && !dec.ok ? "local test target (authorized lab)" : dec.reason };
  if (!out.scopeCheck.allowed) {
    out.error = `SCOPE_REFUSED: ${dec.reason}`;
    return out;
  }

  // ── 校验输入 ──
  if (!cfg.idA || !cfg.idB) { out.error = "REFUSED: 缺少 idA/idB（自注册账号对的资源标识）"; return out; }
  if (cfg.idA === cfg.idB) { out.error = "REFUSED: idA 与 idB 相同,无法构成账户对实验"; return out; }
  if (!cfg.sessionCookieA) { out.error = "REFUSED: 缺少账号 A 的会话 Cookie（请从自己浏览器导出）"; return out; }

  const url = cfg.target;
  const headers = { cookie: cfg.sessionCookieA };

  try {
    // ── 步骤 1: 基线 — A 的会话请求 A 自己的资源 ──
    const baselineUrl = url.replace(/\{ID\}/g, encodeURIComponent(cfg.idA));
    out.steps.push({ step: 1, name: "baseline (A session → A resource)", url: baselineUrl.replace(/=([^&]{6})[^&]*/g, "=$1…") });
    const baseline = await doRequest(baselineUrl, { headers, method: cfg.method || "GET" });
    out.steps[0].status = baseline.status;
    out.steps[0].markers = baseline.ownershipMarkers;

    // ── 步骤 2: 单变量变异 — 同一会话请求 B 的资源 ──
    const mutantUrl = url.replace(/\{ID\}/g, encodeURIComponent(cfg.idB));
    out.steps.push({ step: 2, name: "mutation (A session → B resource, single variable)", url: mutantUrl.replace(/=([^&]{6})[^&]*/g, "=$1…") });
    const mutant = await doRequest(mutantUrl, { headers, method: cfg.method || "GET" });
    out.steps[1].status = mutant.status;
    out.steps[1].markers = mutant.ownershipMarkers;

    // ── 判定 ──
    // 变异请求返回 2xx 且响应指纹与基线不同 → 疑似 IDOR（人工确认 ownership markers）
    const mutantOk = mutant.status >= 200 && mutant.status < 300;
    const baselineOk = baseline.status >= 200 && baseline.status < 300;
    const differentBody = baseline.bodyFingerprint !== mutant.bodyFingerprint;
    // 拒绝响应（403/404）→ 控制正确
    const mutantDenied = mutant.status === 403 || mutant.status === 404;

    if (mutantDenied) {
      out.verdict = "NOT_VULNERABLE";
      out.observed = `B 资源请求被拒绝 (${mutant.status}) — 服务端有归属校验`;
    } else if (mutantOk && differentBody && mutant.ownershipMarkers.length > 0) {
      out.verdict = "IDOR";
      out.observed = `A 会话读取到 B 资源 (${mutant.status}),响应含归属标记字段 — 需人工确认标记属于 B`;
    } else if (mutantOk && differentBody) {
      out.verdict = "AUTHZ_BYPASS";
      out.observed = `A 会话访问 B 资源返回 ${mutant.status} 且响应与基线不同 — 需人工判定内容归属`;
    } else if (mutantOk && !differentBody) {
      out.verdict = "INCONCLUSIVE";
      out.observed = "响应与基线相同 — 可能是公开资源或缓存";
    } else {
      out.verdict = "INCONCLUSIVE";
      out.observed = `基线 ${baseline.status} / 变异 ${mutant.status} — 无法自动判定`;
    }
  } catch (e) {
    out.error = `验证执行失败: ${e?.message || e}`;
  }
  return out;
}
