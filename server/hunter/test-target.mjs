// 本地授权测试靶场：模拟 IDOR 的最小应用（仅用于验证 verify 模块,非真实目标）
// /api/user/{ID} 直接返回请求的 ID 对应的数据 — 有意无归属校验
import http from "node:http";

const users = { u1: { email: "a@test.local", name: "Alice" }, u2: { email: "b@test.local", name: "Bob" } };
const s = http.createServer((req, res) => {
  const m = req.url.match(/\/api\/user\/(u\d)/);
  if (m) {
    res.writeHead(200, { "content-type": "application/json" });
    res.end(JSON.stringify({ user_id: m[1], ...users[m[1]] }));
  } else {
    res.writeHead(404);
    res.end("nf");
  }
});
s.listen(3001, "127.0.0.1", () => console.log("test target on 3001"));
await new Promise((r) => setTimeout(r, 600000));
