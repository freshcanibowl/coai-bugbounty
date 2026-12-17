/* 被动端点发现：从页面内 JS bundle、robots.txt、内联链接中提取 API 端点路径。
   仅访问目标自身域内的公开资源（scope-guard 已在上游校验），不发主动扫描。 */
const MAX_FETCH = 120000; // bytes per asset — 只读头部片段足够提取路径
const PATH_RE = /["'`](\/(?:api|v\d|rest|graphql|service)?\/?[a-zA-Z0-9_\-/.{}$]{3,80})["'`]/g;

export async function run(host, origin) {
  const record = { module: "endpoints", ok: false, data: {}, error: null };
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 12000);
  try {
    const res = await fetch(`${origin || "https://" + host}/`, {
      signal: controller.signal,
      headers: { "user-agent": "CoAi-BBConsole/1.0 (passive recon; authorized)" },
    });
    const html = (await res.text()).slice(0, MAX_FETCH);
    const endpoints = new Set();
    const jsFiles = new Set();

    // 1. 页面里的 <script src>（同域 JS bundle）
    for (const m of html.matchAll(/<script[^>]+src=["']([^"']+)["']/g)) {
      const src = m[1];
      if (src.startsWith("/") || src.includes(host)) {
        jsFiles.add(src.startsWith("http") ? src : `https://${host}${src}`);
      }
    }

    // 2. 内联 HTML 中的 API 形态路径
    for (const m of html.matchAll(PATH_RE)) endpoints.add(m[1]);

    // 3. 逐个读取 JS bundle（限 3 个，防失控）提取路径
    let jsFetched = 0;
    for (const jsUrl of [...jsFiles].slice(0, 3)) {
      if (jsFetched >= 3) break;
      try {
        const jr = await fetch(jsUrl, {
          signal: controller.signal,
          headers: { "user-agent": "CoAi-BBConsole/1.0 (passive recon; authorized)" },
        });
        const body = (await jr.text()).slice(0, MAX_FETCH);
        for (const m of body.matchAll(PATH_RE)) endpoints.add(m[1]);
        jsFetched++;
      } catch { /* 单个 bundle 失败不阻塞 */ }
    }

    // 4. 过滤静态资源误报
    const isStatic = (p) => /\.(css|js|png|jpe?g|svg|gif|ico|woff2?|ttf|map|webp|mp4)$/i.test(p);
    const filtered = [...endpoints].filter((p) => !isStatic(p) && p.length > 4);

    if (filtered.length > 0 || jsFiles.size > 0) {
      record.ok = true;
      record.data = {
        scriptsFound: jsFiles.size,
        jsFetched,
        endpoints: filtered.sort().slice(0, 200),
        total: filtered.length,
      };
    } else {
      record.error = "未发现可提取的端点路径";
    }
  } catch (e) {
    record.error = `端点发现失败: ${e?.message || e}`;
  } finally {
    clearTimeout(timer);
  }
  return record;
}
