/** Single passive HTTP(S) request to the target root: status, headers, redirects. */
export async function run(host, origin) {
  const record = { module: "http", ok: false, data: {}, error: null };
  const controller = new AbortController();
  const t = setTimeout(() => controller.abort(), 10000);
  try {
    const res = await fetch(`${origin || "https://" + host}/`, {
      method: "GET",
      redirect: "follow",
      signal: controller.signal,
      headers: { "user-agent": "CoAi-BBConsole/1.0 (passive recon; authorized)" },
    });
    const h = {};
    res.headers.forEach((v, k) => {
      h[k.toLowerCase()] = v;
    });
    record.ok = true;
    record.data = {
      finalUrl: res.url,
      status: res.status,
      headers: h,
    };
  } catch (e) {
    record.error = `HTTPS 请求失败: ${e?.cause?.code || e.message}`;
  } finally {
    clearTimeout(t);
  }
  return record;
}
