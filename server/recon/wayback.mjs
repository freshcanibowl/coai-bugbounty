/** Wayback Machine CDX API — historical URLs for the host (passive, public). */
export async function run(host) {
  const record = { module: "wayback", ok: false, data: {}, error: null };
  const controller = new AbortController();
  const t = setTimeout(() => controller.abort(), 15000);
  try {
    const res = await fetch(
      `https://web.archive.org/cdx/search/cdx?url=${encodeURIComponent(host)}/*&output=json&limit=300&collapse=urlkey&fl=original,timestamp,statuscode`,
      { signal: controller.signal },
    );
    if (!res.ok) {
      record.error = `Wayback CDX HTTP ${res.status}`;
      return record;
    }
    const rows = await res.json();
    const urls = rows.slice(1).map((r) => ({ url: r[0], timestamp: r[1], status: r[2] }));
    record.ok = true;
    record.data = { total: urls.length, urls: urls.slice(0, 300) };
  } catch (e) {
    record.error = `Wayback 查询失败: ${e.message}`;
  } finally {
    clearTimeout(t);
  }
  return record;
}
