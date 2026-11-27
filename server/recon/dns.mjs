import dns from "node:dns/promises";

/** Passive DNS lookup: A, AAAA, MX, NS, TXT, CNAME.
    All resolver calls are wrapped — ENODATA/NOTFOUND reject as exceptions
    and must never escape the module (they crash the process otherwise). */
export async function run(host) {
  const record = { module: "dns", ok: true, data: {}, error: null };
  const data = {};
  const safe = (fn) =>
    Promise.resolve()
      .then(fn)
      .then((v) => v ?? [])
      .catch(() => []);
  const jobs = [
    ["A", () => dns.resolve4(host)],
    ["AAAA", () => dns.resolve6(host)],
    ["MX", () => dns.resolveMx(host)],
    ["NS", () => dns.resolveNs(host)],
    ["TXT", () => dns.resolveTxt(host)],
    ["CNAME", () => dns.resolveCname(host)],
  ];
  for (const [type, fn] of jobs) {
    data[type] = await safe(fn);
  }
  record.data = data;
  if (!data.A.length && !data.AAAA.length && !data.CNAME.length) {
    record.ok = false;
    record.error = "未解析到 A/AAAA/CNAME 记录";
  }
  return record;
}
