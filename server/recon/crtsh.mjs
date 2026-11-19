/** Certificate transparency via crt.sh (passive, public dataset). */
export async function run(host) {
  const record = { module: "crtsh", ok: false, data: {}, error: null };
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  for (let attempt = 0; attempt < 3; attempt++) {
    const controller = new AbortController();
    const t = setTimeout(() => controller.abort(), 15000);
    try {
      const res = await fetch(
        `https://crt.sh/?q=%25.${encodeURIComponent(host)}&output=json`,
        { signal: controller.signal },
      );
      if (!res.ok) {
        record.error = `crt.sh HTTP ${res.status}`;
        if (res.status >= 500 && attempt < 2) {
          await wait(3000);
          continue;
        }
        return record;
      }
      const rows = await res.json();
      // Deduplicate subdomains seen in certificates; exclude wildcard entries.
      const subs = new Set();
      for (const r of rows) {
        for (const n of String(r.name_value || "").split("\n")) {
          const name = n.trim().toLowerCase().replace(/^\*\./, "");
          if (name && name.endsWith(`.${host.replace(/^\*\./, "")}`)) subs.add(name);
        }
      }
      record.ok = true;
      record.data = { totalCerts: rows.length, subdomains: [...subs].sort().slice(0, 500) };
      return record;
    } catch (e) {
      record.error = `crt.sh 查询失败: ${e.message}`;
    } finally {
      clearTimeout(t);
    }
  }
  return record;
}
