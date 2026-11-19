/* Scope guard — refuses any recon run against a target not covered by the
   program's approved scope. Pure function, no network access. */

/** Extract hostname from a URL or bare domain string. */
export function extractHost(target) {
  const raw = String(target || "").trim();
  if (!raw) return "";
  try {
    return new URL(raw.includes("://") ? raw : `https://${raw}`).hostname.toLowerCase();
  } catch {
    return raw.toLowerCase();
  }
}

/** Match a host against one scope entry. Supports wildcard `*.example.com`
    (matches example.com itself and any depth of subdomains) and exact match. */
export function matchesScope(host, entry) {
  const scope = entry.toLowerCase().replace(/^\./, "");
  if (scope === host) return true;
  if (scope.startsWith("*.")) {
    const base = scope.slice(2);
    return host === base || host.endsWith(`.${base}`);
  }
  return false;
}

/**
 * @param {string} target      URL or domain the user wants to recon
 * @param {string[]} inScope   approved scope entries (may contain wildcards)
 * @param {string[]} outOfScope explicit exclusions — always win
 */
export function checkScope(target, inScope, outOfScope = []) {
  const host = extractHost(target);
  if (!host) return { ok: false, reason: "目标为空,拒绝执行", host: "" };
  if (host === "localhost" || host === "127.0.0.1" || /^(10|192\.168|172\.(1[6-9]|2\d|3[01]))\./.test(host)) {
    return { ok: false, reason: `内网/本机地址 ${host} 不在授权范围内`, host };
  }
  if (outOfScope.some((e) => matchesScope(host, e))) {
    return { ok: false, reason: `${host} 在 out-of-scope 清单中,拒绝执行`, host };
  }
  const matched = (inScope || []).find((e) => matchesScope(host, e));
  if (!matched) {
    return {
      ok: false,
      reason: `${host} 不在已批准的 in-scope 清单中,拒绝执行(白帽约束:仅测试授权资产)`,
      host,
    };
  }
  return { ok: true, reason: "scope 校验通过", matchedScope: matched, host };
}
