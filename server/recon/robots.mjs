/** Passive fetch of robots.txt and .well-known/security.txt. */
async function fetchText(url) {
  const controller = new AbortController();
  const t = setTimeout(() => controller.abort(), 10000);
  try {
    const res = await fetch(url, {
      signal: controller.signal,
      headers: { "user-agent": "CoAi-BBConsole/1.0 (passive recon; authorized)" },
    });
    if (!res.ok) return null;
    return await res.text();
  } catch {
    return null;
  } finally {
    clearTimeout(t);
  }
}

export async function run(host, origin) {
  const record = { module: "wellknown", ok: false, data: {}, error: null };
  const [robots, securityTxt] = await Promise.all([
    fetchText(`https://${host}/robots.txt`),
    fetchText(`https://${host}/.well-known/security.txt`),
  ]);
  if (robots || securityTxt) {
    record.ok = true;
    record.data = { robots: robots?.slice(0, 8000) ?? null, securityTxt: securityTxt?.slice(0, 4000) ?? null };
  } else {
    record.error = "未获取到 robots.txt / security.txt";
  }
  return record;
}
