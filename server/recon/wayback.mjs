/** Wayback Machine CDX API — historical URLs for the host (passive, public).
    Note: the `/*` wildcard query is slow upstream and often times out; use a
    plain host query first (fast, reliable), fall back to wildcard on success. */
export async function run(host) {
  const record = { module: "wayback", ok: false, data: {}, error: null };
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  const query = `url=${encodeURIComponent(host)}&output=json&limit=300&collapse=urlkey&fl=original,timestamp,statuscode`;
  for (let attempt = 0; attempt < 2; attempt++) {
    const controller = new AbortController();
    const t = setTimeout(() => controller.abort(), 25000);
    try {
      const res = await fetch(`https://web.archive.org/cdx/search/cdx?${query}`, {
        signal: controller.signal,
      });
      if (!res.ok) {
        record.error = `Wayback CDX HTTP ${res.status}`;
        if ([502, 503, 504].includes(res.status) && attempt < 1) {
          await wait(3000);
          continue;
        }
        return record;
      }
      const rows = await res.json();
      const urls = rows.slice(1).map((r) => ({ url: r[0], timestamp: r[1], status: r[2] }));
      record.ok = true;
      record.data = { total: urls.length, urls: urls.slice(0, 300) };
      return record;
    } catch (e) {
      record.error = `Wayback 查询失败: ${e.message}`;
    } finally {
      clearTimeout(t);
    }
  }
  return record;
}
